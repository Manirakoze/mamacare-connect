import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.js'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.tokens.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    notification: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
    },
    helperProfile: { findMany: vi.fn(), count: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    service: { findMany: vi.fn() },
    refreshToken: {},
    $transaction: vi.fn(),
  },
}))

const now = new Date('2026-12-08T12:00:00.000Z')

function authHeader(userId = 'family-1', status: 'ACTIVE' | 'SUSPENDED' = 'ACTIVE') {
  vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: userId, role: 'FAMILY', status } as never)
  return { Authorization: `Bearer ${createAccessToken(userId, 'FAMILY')}` }
}

function notificationRecord(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'notification-1',
    userId: 'family-1',
    type: 'NEW_MESSAGE',
    title: 'New booking message',
    message: 'You have a new message.',
    link: '/bookings/booking-1/messages',
    readAt: null,
    createdAt: now,
    ...overrides,
  }
}

describe('notification routes', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requires authentication', async () => {
    expect((await request(app).get('/api/notifications')).status).toBe(401)
    expect((await request(app).get('/api/notifications/unread-count')).status).toBe(401)
    expect((await request(app).patch('/api/notifications/read-all')).status).toBe(401)
  })

  it('rejects suspended users', async () => {
    const response = await request(app)
      .get('/api/notifications')
      .set(authHeader('family-1', 'SUSPENDED'))

    expect(response.status).toBe(403)
    expect(prisma.notification.findMany).not.toHaveBeenCalled()
  })

  it('lists only the authenticated user notifications without internal ownership fields', async () => {
    vi.mocked(prisma.notification.findMany).mockResolvedValueOnce([notificationRecord()] as never)

    const response = await request(app)
      .get('/api/notifications?unreadOnly=true')
      .set(authHeader())

    expect(response.status).toBe(200)
    expect(response.body.notifications[0].userId).toBeUndefined()
    expect(response.body.nextCursor).toBeNull()
    expect(prisma.notification.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 'family-1', readAt: null, deletedAt: null },
    }))
  })

  it('supports cursor pagination', async () => {
    vi.mocked(prisma.notification.findFirst).mockResolvedValueOnce({ id: 'notification-3' } as never)
    vi.mocked(prisma.notification.findMany).mockResolvedValueOnce([
      notificationRecord({ id: 'notification-2' }),
      notificationRecord({ id: 'notification-1' }),
    ] as never)

    const response = await request(app)
      .get('/api/notifications?limit=1&cursor=notification-3')
      .set(authHeader())

    expect(response.status).toBe(200)
    expect(response.body.nextCursor).toBe('notification-2')
    expect(prisma.notification.findMany).toHaveBeenCalledWith(expect.objectContaining({
      cursor: { id: 'notification-3' },
      skip: 1,
      take: 2,
    }))
  })

  it('rejects unknown list query fields', async () => {
    const response = await request(app)
      .get('/api/notifications?userId=someone-else')
      .set(authHeader())

    expect(response.status).toBe(400)
    expect(prisma.notification.findMany).not.toHaveBeenCalled()
  })

  it('returns the authenticated user unread count', async () => {
    vi.mocked(prisma.notification.count).mockResolvedValueOnce(4)

    const response = await request(app)
      .get('/api/notifications/unread-count')
      .set(authHeader())

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ unreadCount: 4 })
    expect(prisma.notification.count).toHaveBeenCalledWith({
      where: { userId: 'family-1', readAt: null, deletedAt: null },
    })
  })

  it('marks only an owned notification read', async () => {
    vi.mocked(prisma.notification.findFirst).mockResolvedValueOnce(notificationRecord() as never)
    vi.mocked(prisma.notification.update).mockResolvedValueOnce(
      notificationRecord({ readAt: now }) as never,
    )

    const response = await request(app)
      .patch('/api/notifications/notification-1/read')
      .set(authHeader())

    expect(response.status).toBe(200)
    expect(prisma.notification.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'notification-1', userId: 'family-1', deletedAt: null },
    }))
    expect(response.body.notification.readAt).toBe(now.toISOString())
  })

  it('hides another user notification during read or deletion', async () => {
    vi.mocked(prisma.notification.findFirst).mockResolvedValue(null)

    const read = await request(app)
      .patch('/api/notifications/foreign/read')
      .set(authHeader())
    const deleted = await request(app)
      .delete('/api/notifications/foreign')
      .set(authHeader())

    expect(read.status).toBe(404)
    expect(deleted.status).toBe(404)
    expect(prisma.notification.update).not.toHaveBeenCalled()
    expect(prisma.notification.delete).not.toHaveBeenCalled()
  })

  it('marks every unread owned notification read', async () => {
    vi.mocked(prisma.notification.updateMany).mockResolvedValueOnce({ count: 3 })

    const response = await request(app)
      .patch('/api/notifications/read-all')
      .set(authHeader())

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ updatedCount: 3 })
    expect(prisma.notification.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 'family-1', readAt: null, deletedAt: null },
    }))
  })

  it('deletes only an owned notification', async () => {
    vi.mocked(prisma.notification.findFirst).mockResolvedValueOnce({ id: 'notification-1' } as never)
    vi.mocked(prisma.notification.update).mockResolvedValueOnce(notificationRecord() as never)

    const response = await request(app)
      .delete('/api/notifications/notification-1')
      .set(authHeader())

    expect(response.status).toBe(204)
    expect(prisma.notification.update).toHaveBeenCalledWith({
      where: { id: 'notification-1' },
      data: { deletedAt: expect.any(Date) },
    })
    expect(prisma.notification.delete).not.toHaveBeenCalled()
  })
})
