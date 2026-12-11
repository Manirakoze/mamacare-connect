import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.js'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.tokens.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    dispute: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    notification: { create: vi.fn() },
    refreshToken: {},
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  },
}))

const now = new Date('2026-12-10T12:00:00.000Z')

function authHeader(userId: string, role: 'FAMILY' | 'HELPER' = 'FAMILY') {
  vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: userId, role, status: 'ACTIVE' } as never)
  return { Authorization: `Bearer ${createAccessToken(userId, role)}` }
}

function disputeRecord(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'dispute-1', bookingId: 'booking-1', openedById: 'family-1', status: 'OPEN',
    reason: 'The agreed service was not completed as expected.',
    familyStatement: null, helperStatement: null, resolution: null, resolutionNotes: null,
    resolvedAt: null, closedAt: null, createdAt: now, updatedAt: now,
    ...overrides,
  }
}

describe('participant dispute routes', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    const transaction = { ...prisma, $queryRaw: prisma.$queryRaw }
    const transactionMock = prisma.$transaction as unknown as ReturnType<typeof vi.fn>
    transactionMock.mockImplementation(
      async (operation: (client: typeof transaction) => Promise<unknown>) => operation(transaction),
    )
  })

  it('allows only booking participants to open a dispute', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{
      familyId: 'family-1', helperId: 'helper-1', status: 'IN_PROGRESS',
      startDateTime: now, endDateTime: now, completedAt: null,
    }])

    const response = await request(app)
      .post('/api/bookings/booking-1/disputes')
      .set(authHeader('other-user'))
      .send({ reason: 'The agreed service was not completed as expected.' })

    expect(response.status).toBe(404)
    expect(prisma.dispute.create).not.toHaveBeenCalled()
  })

  it('rejects booking statuses that are not disputable', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{
      familyId: 'family-1', helperId: 'helper-1', status: 'CANCELLED',
      startDateTime: now, endDateTime: now, completedAt: null,
    }])

    const response = await request(app)
      .post('/api/bookings/booking-1/disputes')
      .set(authHeader('family-1'))
      .send({ reason: 'The agreed service was not completed as expected.' })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('BOOKING_NOT_DISPUTABLE')
  })

  it('prevents a second active dispute on one booking', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{
      familyId: 'family-1', helperId: 'helper-1', status: 'COMPLETED',
      startDateTime: now, endDateTime: now, completedAt: now,
    }])
    vi.mocked(prisma.dispute.findFirst).mockResolvedValueOnce({ id: 'existing-dispute' } as never)

    const response = await request(app)
      .post('/api/bookings/booking-1/disputes')
      .set(authHeader('family-1'))
      .send({ reason: 'The agreed service was not completed as expected.' })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('DISPUTE_ALREADY_EXISTS')
  })

  it('creates a dispute, history record, and participant notifications', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{
      familyId: 'family-1', helperId: 'helper-1', status: 'COMPLETED',
      startDateTime: now, endDateTime: now, completedAt: now,
    }])
    vi.mocked(prisma.dispute.findFirst).mockResolvedValueOnce(null)
    vi.mocked(prisma.dispute.create).mockResolvedValueOnce(disputeRecord() as never)
    vi.mocked(prisma.notification.create).mockResolvedValue({
      id: 'notification-1', userId: 'family-1', type: 'DISPUTE_UPDATED',
      title: 'Dispute update', message: 'Opened.', link: '/bookings/booking-1',
      readAt: null, createdAt: now,
    } as never)

    const response = await request(app)
      .post('/api/bookings/booking-1/disputes')
      .set(authHeader('family-1'))
      .send({ reason: '  The agreed service was not completed as expected.  ' })

    expect(response.status).toBe(201)
    expect(prisma.dispute.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        bookingId: 'booking-1', openedById: 'family-1',
        reason: 'The agreed service was not completed as expected.',
        history: { create: { actorId: 'family-1', toStatus: 'OPEN', note: 'Dispute opened.' } },
      }),
    }))
    expect(prisma.notification.create).toHaveBeenCalledTimes(2)
  })

  it('lists and returns only disputes visible to the participant', async () => {
    vi.mocked(prisma.dispute.findMany).mockResolvedValueOnce([disputeRecord()] as never)

    const response = await request(app)
      .get('/api/disputes/me?limit=1')
      .set(authHeader('family-1'))

    expect(response.status).toBe(200)
    expect(response.body.disputes[0].adminNotes).toBeUndefined()
    expect(response.body.disputes[0].assignedToId).toBeUndefined()
  })

  it('protects dispute details from other users', async () => {
    vi.mocked(prisma.dispute.findFirst).mockResolvedValueOnce(null)

    const response = await request(app)
      .get('/api/disputes/dispute-1')
      .set(authHeader('other-user'))

    expect(response.status).toBe(404)
  })

  it('rejects statements from non-booking participants', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([])

    const response = await request(app)
      .post('/api/disputes/dispute-1/statement')
      .set(authHeader('other-user'))
      .send({ statement: 'This user must not add a statement to the dispute.' })

    expect(response.status).toBe(404)
    expect(prisma.dispute.update).not.toHaveBeenCalled()
  })

  it('updates only the family statement for the family participant', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{
      familyId: 'family-1', helperId: 'helper-1', status: 'OPEN',
    }])
    vi.mocked(prisma.dispute.update).mockResolvedValueOnce(disputeRecord({
      familyStatement: 'The family statement with sufficient detail.',
    }) as never)

    const response = await request(app)
      .post('/api/disputes/dispute-1/statement')
      .set(authHeader('family-1'))
      .send({ statement: ' The family statement with sufficient detail. ' })

    expect(response.status).toBe(200)
    expect(prisma.dispute.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { familyStatement: 'The family statement with sufficient detail.' },
    }))
  })

  it('updates only the helper statement for the helper participant', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{
      familyId: 'family-1', helperId: 'helper-1', status: 'UNDER_REVIEW',
    }])
    vi.mocked(prisma.dispute.update).mockResolvedValueOnce(disputeRecord({
      helperStatement: 'The helper statement with sufficient detail.',
    }) as never)

    const response = await request(app)
      .post('/api/disputes/dispute-1/statement')
      .set(authHeader('helper-1', 'HELPER'))
      .send({ statement: 'The helper statement with sufficient detail.' })

    expect(response.status).toBe(200)
    expect(prisma.dispute.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { helperStatement: 'The helper statement with sufficient detail.' },
    }))
  })

  it('rejects statements after resolution and rejects admin-only fields', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{
      familyId: 'family-1', helperId: 'helper-1', status: 'RESOLVED',
    }])

    const closed = await request(app)
      .post('/api/disputes/dispute-1/statement')
      .set(authHeader('family-1'))
      .send({ statement: 'The family statement with sufficient detail.' })
    const forged = await request(app)
      .post('/api/bookings/booking-1/disputes')
      .set(authHeader('family-1'))
      .send({ reason: 'A sufficiently detailed dispute reason.', adminNotes: 'Private' })

    expect(closed.status).toBe(409)
    expect(forged.status).toBe(400)
  })
})
