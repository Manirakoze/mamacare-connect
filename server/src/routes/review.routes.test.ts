import request from 'supertest'
import { Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.js'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.tokens.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    booking: { findUnique: vi.fn() },
    review: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      aggregate: vi.fn(),
      groupBy: vi.fn(),
    },
    helperProfile: { findFirst: vi.fn(), update: vi.fn() },
    notification: { create: vi.fn() },
    refreshToken: {},
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  },
}))

const now = new Date('2026-12-08T12:00:00.000Z')

function authHeader(userId: string, role: 'FAMILY' | 'HELPER' = 'FAMILY') {
  vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: userId, role, status: 'ACTIVE' } as never)
  return { Authorization: `Bearer ${createAccessToken(userId, role)}` }
}

function reviewRecord(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'review-1',
    rating: 5,
    category1Rating: 5,
    category2Rating: 4,
    category3Rating: 5,
    comment: 'Excellent support.',
    helperReply: null,
    repliedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

describe('review routes', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    const transactionClient = {
      ...prisma,
      $queryRaw: prisma.$queryRaw,
      $executeRaw: vi.fn().mockResolvedValue(1),
    }
    const transactionMock = prisma.$transaction as unknown as ReturnType<typeof vi.fn>
    transactionMock.mockImplementation(
      async (operation: (client: typeof transactionClient) => Promise<unknown>) =>
        operation(transactionClient),
    )
  })

  it('allows only families to create reviews', async () => {
    const helper = await request(app)
      .post('/api/bookings/booking-1/review')
      .set(authHeader('helper-1', 'HELPER'))
      .send({ rating: 5 })

    expect(helper.status).toBe(403)
  })

  it('rejects a review for an incomplete booking', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({
      familyId: 'family-1', helperId: 'helper-1', status: 'ACCEPTED',
    } as never)

    const response = await request(app)
      .post('/api/bookings/booking-1/review')
      .set(authHeader('family-1'))
      .send({ rating: 5 })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('BOOKING_NOT_COMPLETED')
  })

  it('derives family ownership from the booking', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({
      familyId: 'family-1', helperId: 'helper-1', status: 'COMPLETED', completedAt: new Date(),
    } as never)

    const response = await request(app)
      .post('/api/bookings/booking-1/review')
      .set(authHeader('other-family'))
      .send({ rating: 5 })

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('BOOKING_NOT_FOUND')
    expect(prisma.review.create).not.toHaveBeenCalled()
  })

  it('rejects client-supplied review participants', async () => {
    const response = await request(app)
      .post('/api/bookings/booking-1/review')
      .set(authHeader('family-1'))
      .send({ rating: 5, familyId: 'family-1', helperId: 'helper-1' })

    expect(response.status).toBe(400)
    expect(prisma.booking.findUnique).not.toHaveBeenCalled()
  })

  it('rejects a family from reviewing itself', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({
      familyId: 'family-1', helperId: 'family-1', status: 'COMPLETED', completedAt: new Date(),
    } as never)

    const response = await request(app)
      .post('/api/bookings/booking-1/review')
      .set(authHeader('family-1'))
      .send({ rating: 5 })

    expect(response.status).toBe(403)
    expect(response.body.error.code).toBe('REVIEW_SELF_FORBIDDEN')
  })

  it('returns a conflict for duplicate booking reviews', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({
      familyId: 'family-1', helperId: 'helper-1', status: 'COMPLETED', completedAt: new Date(),
    } as never)
    vi.mocked(prisma.review.create).mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    )

    const response = await request(app)
      .post('/api/bookings/booking-1/review')
      .set(authHeader('family-1'))
      .send({ rating: 5 })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('REVIEW_ALREADY_EXISTS')
  })

  it('creates a completed-booking review and notification transactionally', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({
      familyId: 'family-1', helperId: 'helper-1', status: 'COMPLETED', completedAt: now,
    } as never)
    vi.mocked(prisma.review.create).mockResolvedValueOnce(reviewRecord() as never)
    vi.mocked(prisma.review.aggregate).mockResolvedValueOnce({
      _avg: { rating: 5 }, _count: { _all: 1 },
    } as never)
    vi.mocked(prisma.notification.create).mockResolvedValueOnce({
      id: 'notification-1', userId: 'helper-1', type: 'REVIEW_RECEIVED', title: 'New review',
      message: 'A family reviewed your completed booking.', link: '/bookings/booking-1',
      readAt: null, createdAt: now,
    } as never)

    const response = await request(app)
      .post('/api/bookings/booking-1/review')
      .set(authHeader('family-1'))
      .send({ rating: 5, communicationRating: 4, comment: ' Excellent support ' })

    expect(response.status).toBe(201)
    expect(prisma.review.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ familyId: 'family-1', helperId: 'helper-1', category1Rating: 4 }),
    }))
    expect(prisma.notification.create).toHaveBeenCalled()
  })

  it('lists paginated reviews without private participant identifiers', async () => {
    vi.mocked(prisma.helperProfile.findFirst).mockResolvedValueOnce({ userId: 'helper-1' } as never)
    vi.mocked(prisma.review.findMany).mockResolvedValueOnce([reviewRecord()] as never)
    vi.mocked(prisma.review.groupBy).mockResolvedValueOnce([
      { rating: 5, _count: { _all: 1 } },
    ] as never)

    const response = await request(app).get('/api/helpers/helper-profile/reviews?limit=1')

    expect(response.status).toBe(200)
    expect(response.body.reviews[0].familyId).toBeUndefined()
    expect(response.body.reviews[0].helperId).toBeUndefined()
    expect(response.body.reviews[0].communicationRating).toBe(5)
    expect(response.body.reviewSummary).toEqual({
      averageRating: 5,
      totalVisibleReviews: 1,
      ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
    })
    expect(prisma.review.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { helperId: 'helper-1', hiddenAt: null, deletedAt: null },
    }))
  })

  it('prevents another family from editing or deleting a review', async () => {
    vi.mocked(prisma.review.findFirst).mockResolvedValue(null)

    const update = await request(app)
      .patch('/api/reviews/review-1')
      .set(authHeader('other-family'))
      .send({ rating: 4 })
    const deleted = await request(app)
      .delete('/api/reviews/review-1')
      .set(authHeader('other-family'))

    expect(update.status).toBe(404)
    expect(deleted.status).toBe(404)
    expect(prisma.review.delete).not.toHaveBeenCalled()
  })

  it('soft-deletes an owned review for audit retention', async () => {
    vi.mocked(prisma.review.findFirst).mockResolvedValueOnce({
      id: 'review-1', helperId: 'helper-1', createdAt: new Date(),
    } as never)
    vi.mocked(prisma.review.update).mockResolvedValueOnce(reviewRecord({ deletedAt: new Date() }) as never)
    vi.mocked(prisma.review.aggregate).mockResolvedValueOnce({
      _avg: { rating: null }, _count: { _all: 0 },
    } as never)

    const response = await request(app)
      .delete('/api/reviews/review-1')
      .set(authHeader('family-1'))

    expect(response.status).toBe(204)
    expect(prisma.review.update).toHaveBeenCalledWith({
      where: { id: 'review-1' },
      data: { deletedAt: expect.any(Date) },
    })
    expect(prisma.review.delete).not.toHaveBeenCalled()
  })

  it('allows only the reviewed helper to reply', async () => {
    vi.mocked(prisma.review.findFirst).mockResolvedValueOnce({ id: 'review-1', familyId: 'family-1' } as never)
    vi.mocked(prisma.review.findUniqueOrThrow).mockResolvedValueOnce(reviewRecord() as never)
    vi.mocked(prisma.review.update).mockResolvedValueOnce(reviewRecord({
      helperReply: 'Thank you for your feedback.', repliedAt: now,
    }) as never)
    vi.mocked(prisma.notification.create).mockResolvedValueOnce({
      id: 'notification-1', userId: 'family-1', type: 'SYSTEM',
      title: 'Helper replied to your review', message: 'Your helper has responded to your review.',
      link: '/bookings', readAt: null, createdAt: now,
    } as never)
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{
      id: 'review-1', familyId: 'family-1', hiddenAt: null, helperReply: null, repliedAt: null,
    }])

    const response = await request(app)
      .post('/api/reviews/review-1/reply')
      .set(authHeader('helper-1', 'HELPER'))
      .send({ reply: 'Thank you for your feedback.' })

    expect(response.status).toBe(200)
    expect(prisma.review.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'review-1' },
      data: expect.objectContaining({ helperReply: 'Thank you for your feedback.' }),
    }))
  })

  it('rejects empty replies and out-of-range ratings', async () => {
    const reply = await request(app)
      .post('/api/reviews/review-1/reply')
      .set(authHeader('helper-1', 'HELPER'))
      .send({ reply: '   ' })
    const rating = await request(app)
      .patch('/api/reviews/review-1')
      .set(authHeader('family-1'))
      .send({ rating: 6 })

    expect(reply.status).toBe(400)
    expect(rating.status).toBe(400)
  })
})
