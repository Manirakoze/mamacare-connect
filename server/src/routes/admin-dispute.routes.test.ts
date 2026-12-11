import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.js'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.tokens.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    dispute: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    notification: { create: vi.fn() },
    refreshToken: {},
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  },
}))

const now = new Date('2026-12-10T12:00:00.000Z')

function authHeader(role: 'ADMIN' | 'FAMILY' = 'ADMIN') {
  const userId = role === 'ADMIN' ? 'admin-1' : 'family-1'
  vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: userId, role, status: 'ACTIVE' } as never)
  return { Authorization: `Bearer ${createAccessToken(userId, role)}` }
}

function disputeRecord(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'dispute-1',
    bookingId: 'booking-1',
    openedById: 'family-1',
    assignedToId: null,
    status: 'OPEN',
    reason: 'Service disagreement',
    familyStatement: 'Family statement',
    helperStatement: 'Helper statement',
    adminNotes: null,
    resolution: null,
    resolutionNotes: null,
    resolvedAt: null,
    closedAt: null,
    createdAt: now,
    updatedAt: now,
    booking: {
      familyId: 'family-1', helperId: 'helper-1', startDateTime: now, endDateTime: now,
      service: { id: 'service-1', name: 'Household support' },
    },
    history: [],
    ...overrides,
  }
}

function lockRecord(status: string) {
  return { status, bookingId: 'booking-1', familyId: 'family-1', helperId: 'helper-1' }
}

function notificationRecord() {
  return {
    id: 'notification-1', userId: 'family-1', type: 'DISPUTE_UPDATED',
    title: 'Dispute update', message: 'Updated.', link: '/bookings/booking-1',
    readAt: null, createdAt: now,
  }
}

describe('admin dispute routes', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    const transaction = { ...prisma, $queryRaw: prisma.$queryRaw }
    const transactionMock = prisma.$transaction as unknown as ReturnType<typeof vi.fn>
    transactionMock.mockImplementation(
      async (operation: (client: typeof transaction) => Promise<unknown>) => operation(transaction),
    )
  })

  it('requires administrator authorization', async () => {
    expect((await request(app).get('/api/admin/disputes')).status).toBe(401)
    const response = await request(app).get('/api/admin/disputes').set(authHeader('FAMILY'))
    expect(response.status).toBe(403)
  })

  it('lists and filters disputes', async () => {
    vi.mocked(prisma.dispute.findMany).mockResolvedValueOnce([disputeRecord()] as never)

    const response = await request(app)
      .get('/api/admin/disputes?status=OPEN&limit=1')
      .set(authHeader())

    expect(response.status).toBe(200)
    expect(prisma.dispute.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: 'OPEN' },
    }))
  })

  it('returns full administrative dispute details', async () => {
    vi.mocked(prisma.dispute.findUnique).mockResolvedValueOnce(disputeRecord() as never)

    const response = await request(app)
      .get('/api/admin/disputes/dispute-1')
      .set(authHeader())

    expect(response.status).toBe(200)
    expect(response.body.dispute.familyStatement).toBe('Family statement')
    expect(response.body.dispute.adminNotes).toBeNull()
  })

  it('assigns the dispute to the acting administrator', async () => {
    vi.mocked(prisma.dispute.update).mockResolvedValueOnce(disputeRecord({ assignedToId: 'admin-1' }) as never)

    const response = await request(app)
      .patch('/api/admin/disputes/dispute-1/assign')
      .set(authHeader())
      .send({})

    expect(response.status).toBe(200)
    expect(prisma.dispute.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { assignedToId: 'admin-1' },
    }))
  })

  it('validates another administrator assignee', async () => {
    vi.mocked(prisma.user.findUnique)
      .mockResolvedValueOnce({ id: 'admin-1', role: 'ADMIN', status: 'ACTIVE' } as never)
      .mockResolvedValueOnce({ id: 'helper-1', role: 'HELPER', status: 'ACTIVE' } as never)

    const response = await request(app)
      .patch('/api/admin/disputes/dispute-1/assign')
      .set(authHeader())
      .send({ adminId: 'helper-1' })

    expect(response.status).toBe(400)
    expect(prisma.dispute.update).not.toHaveBeenCalled()
  })

  it('records status history and notifies both participants', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([lockRecord('OPEN')])
    vi.mocked(prisma.dispute.update).mockResolvedValueOnce(disputeRecord({ status: 'UNDER_REVIEW' }) as never)
    vi.mocked(prisma.notification.create).mockResolvedValue(notificationRecord() as never)

    const response = await request(app)
      .patch('/api/admin/disputes/dispute-1/status')
      .set(authHeader())
      .send({ status: 'UNDER_REVIEW', note: 'Investigation started.' })

    expect(response.status).toBe(200)
    expect(prisma.dispute.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        status: 'UNDER_REVIEW',
        history: { create: expect.objectContaining({
          actorId: 'admin-1', fromStatus: 'OPEN', toStatus: 'UNDER_REVIEW',
        }) },
      }),
    }))
    expect(prisma.notification.create).toHaveBeenCalledTimes(2)
  })

  it('rejects terminal status updates through the status endpoint', async () => {
    const response = await request(app)
      .patch('/api/admin/disputes/dispute-1/status')
      .set(authHeader())
      .send({ status: 'RESOLVED', note: 'Forged resolution.' })

    expect(response.status).toBe(400)
    expect(prisma.dispute.update).not.toHaveBeenCalled()
  })

  it('rejects invalid dispute transitions', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([lockRecord('CLOSED')])

    const response = await request(app)
      .patch('/api/admin/disputes/dispute-1/status')
      .set(authHeader())
      .send({ status: 'UNDER_REVIEW' })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('INVALID_DISPUTE_STATUS_TRANSITION')
  })

  it('resolves a dispute with resolution audit history', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([lockRecord('UNDER_REVIEW')])
    vi.mocked(prisma.dispute.update).mockResolvedValueOnce(disputeRecord({
      status: 'RESOLVED', resolution: 'PARTIAL_REFUND',
      resolutionNotes: 'Partial refund approved after review.', resolvedAt: now,
    }) as never)
    vi.mocked(prisma.notification.create).mockResolvedValue(notificationRecord() as never)

    const response = await request(app)
      .patch('/api/admin/disputes/dispute-1/resolve')
      .set(authHeader())
      .send({ resolution: 'PARTIAL_REFUND', resolutionNotes: 'Partial refund approved after review.' })

    expect(response.status).toBe(200)
    expect(prisma.dispute.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        status: 'RESOLVED', resolution: 'PARTIAL_REFUND', resolvedAt: expect.any(Date),
      }),
    }))
  })

  it('closes only a resolved dispute', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([lockRecord('RESOLVED')])
    vi.mocked(prisma.dispute.update).mockResolvedValueOnce(disputeRecord({ status: 'CLOSED', closedAt: now }) as never)
    vi.mocked(prisma.notification.create).mockResolvedValue(notificationRecord() as never)

    const response = await request(app)
      .patch('/api/admin/disputes/dispute-1/close')
      .set(authHeader())
      .send({ note: 'Resolution complete.' })

    expect(response.status).toBe(200)
    expect(prisma.dispute.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: 'CLOSED', closedAt: expect.any(Date) }),
    }))
  })
})
