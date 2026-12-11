import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.js'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.tokens.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    review: { aggregate: vi.fn() },
    helperProfile: { update: vi.fn() },
    refreshToken: {},
    reviewModerationAudit: { create: vi.fn() },
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
    $executeRaw: vi.fn(),
  },
}))

function authHeader(role: 'ADMIN' | 'FAMILY' = 'ADMIN') {
  const userId = role === 'ADMIN' ? 'admin-1' : 'family-1'
  vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: userId, role, status: 'ACTIVE' } as never)
  return { Authorization: `Bearer ${createAccessToken(userId, role)}` }
}

describe('admin review moderation routes', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    const client = { ...prisma }
    const transactionMock = prisma.$transaction as unknown as ReturnType<typeof vi.fn>
    transactionMock.mockImplementation(async (operation: (tx: typeof client) => Promise<unknown>) =>
      operation(client),
    )
  })

  it('requires administrator authorization', async () => {
    expect((await request(app).patch('/api/admin/reviews/review-1/hide').send({ reason: 'Policy violation.' })).status).toBe(401)

    const response = await request(app)
      .patch('/api/admin/reviews/review-1/hide')
      .set(authHeader('FAMILY'))
      .send({ reason: 'Policy violation.' })
    expect(response.status).toBe(403)
  })

  it('requires an audited hide reason', async () => {
    const response = await request(app)
      .patch('/api/admin/reviews/review-1/hide')
      .set(authHeader())
      .send({ reason: 'short' })

    expect(response.status).toBe(400)
    expect(prisma.$executeRaw).not.toHaveBeenCalled()
  })

  it('hides a visible review and refreshes visible helper ratings', async () => {
    vi.mocked(prisma.$queryRaw)
      .mockResolvedValueOnce([{ helperId: 'helper-1', hiddenAt: null }])
      .mockResolvedValueOnce([{ averageRating: 4.5, total: 2n }])
    vi.mocked(prisma.review.aggregate).mockResolvedValueOnce({
      _avg: { rating: 4.5 }, _count: { _all: 2 },
    } as never)
    vi.mocked(prisma.$executeRaw).mockResolvedValueOnce(1)

    const response = await request(app)
      .patch('/api/admin/reviews/review-1/hide')
      .set(authHeader())
      .send({ reason: 'Contains disallowed personal information.' })

    expect(response.status).toBe(200)
    expect(prisma.$executeRaw).toHaveBeenCalled()
    expect(prisma.helperProfile.update).toHaveBeenCalledWith({
      where: { userId: 'helper-1' },
      data: { averageRating: 4.5, ratingCount: 2 },
    })
    expect(prisma.reviewModerationAudit.create).toHaveBeenCalledWith({
      data: {
        reviewId: 'review-1',
        adminId: 'admin-1',
        action: 'HIDE',
        reason: 'Contains disallowed personal information.',
      },
    })
  })

  it('rejects hiding an already hidden review', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([
      { helperId: 'helper-1', hiddenAt: new Date() },
    ])

    const response = await request(app)
      .patch('/api/admin/reviews/review-1/hide')
      .set(authHeader())
      .send({ reason: 'Contains disallowed personal information.' })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('REVIEW_ALREADY_HIDDEN')
  })

  it('restores a hidden review and refreshes visible helper ratings', async () => {
    vi.mocked(prisma.$queryRaw)
      .mockResolvedValueOnce([{ helperId: 'helper-1', hiddenAt: new Date() }])
      .mockResolvedValueOnce([{ averageRating: 4.2, total: 3n }])
    vi.mocked(prisma.review.aggregate).mockResolvedValueOnce({
      _avg: { rating: 4.2 }, _count: { _all: 3 },
    } as never)
    vi.mocked(prisma.$executeRaw).mockResolvedValueOnce(1)

    const response = await request(app)
      .patch('/api/admin/reviews/review-1/restore')
      .set(authHeader())
      .send({ reason: 'Appeal completed successfully.' })

    expect(response.status).toBe(200)
    expect(prisma.$executeRaw).toHaveBeenCalled()
    expect(prisma.helperProfile.update).toHaveBeenCalledWith({
      where: { userId: 'helper-1' },
      data: { averageRating: 4.2, ratingCount: 3 },
    })
    expect(prisma.reviewModerationAudit.create).toHaveBeenCalledWith({
      data: {
        reviewId: 'review-1',
        adminId: 'admin-1',
        action: 'RESTORE',
        reason: 'Appeal completed successfully.',
      },
    })
  })
})
