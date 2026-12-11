import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.js'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.tokens.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    booking: { findUnique: vi.fn() },
    message: { findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    notification: { create: vi.fn() },
    helperProfile: { findMany: vi.fn(), count: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    service: { findMany: vi.fn() },
    refreshToken: {},
    $transaction: vi.fn(),
  },
}))

const now = new Date()

function authHeader(
  userId: string,
  role: 'FAMILY' | 'HELPER' | 'ADMIN' = 'FAMILY',
  status: 'ACTIVE' | 'SUSPENDED' = 'ACTIVE',
) {
  vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: userId, role, status } as never)
  return { Authorization: `Bearer ${createAccessToken(userId, role)}` }
}

function messageRecord(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'message-1',
    bookingId: 'booking-1',
    senderId: 'family-1',
    receiverId: 'helper-1',
    content: 'Hello',
    readAt: null,
    editedAt: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

describe('message routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const transactionMock = prisma.$transaction as unknown as ReturnType<typeof vi.fn>
    transactionMock.mockImplementation(
      async (operation: (client: typeof prisma) => Promise<unknown>) => operation(prisma),
    )
  })

  it('requires authentication', async () => {
    expect((await request(app).get('/api/bookings/booking-1/messages')).status).toBe(401)
    expect((await request(app).patch('/api/messages/message-1/read')).status).toBe(401)
  })

  it('lists booking messages for a participant and redacts deleted content', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({ familyId: 'family-1', helperId: 'helper-1' } as never)
    vi.mocked(prisma.message.findMany).mockResolvedValueOnce([
      messageRecord(),
      messageRecord({ id: 'message-2', content: '[deleted]', deletedAt: now }),
    ] as never)

    const response = await request(app)
      .get('/api/bookings/booking-1/messages')
      .set(authHeader('family-1'))

    expect(response.status).toBe(200)
    expect(response.body.messages[0].content).toBe('Hello')
    expect(response.body.messages[1].content).toBe('[Message deleted]')
    expect(response.body.nextCursor).toBeNull()
  })

  it('hides messages when the authenticated user is not a booking participant', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({ familyId: 'family-1', helperId: 'helper-1' } as never)

    const response = await request(app)
      .get('/api/bookings/booking-1/messages')
      .set(authHeader('other-family'))

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('BOOKING_NOT_FOUND')
  })

  it('creates a message and notification for the other participant', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({ familyId: 'family-1', helperId: 'helper-1' } as never)
    vi.mocked(prisma.message.create).mockResolvedValueOnce(messageRecord() as never)
    vi.mocked(prisma.notification.create).mockResolvedValueOnce({ id: 'notification-1' } as never)

    const response = await request(app)
      .post('/api/bookings/booking-1/messages')
      .set(authHeader('family-1'))
      .send({ content: ' Hello ' })

    expect(response.status).toBe(201)
    expect(prisma.message.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ senderId: 'family-1', receiverId: 'helper-1', content: 'Hello' }),
    }))
    expect(prisma.notification.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ userId: 'helper-1', type: 'NEW_MESSAGE' }),
    }))
  })

  it('rejects empty and overlong messages', async () => {
    const empty = await request(app)
      .post('/api/bookings/booking-1/messages')
      .set(authHeader('family-empty'))
      .send({ content: '   ' })
    const overlong = await request(app)
      .post('/api/bookings/booking-1/messages')
      .set(authHeader('family-long'))
      .send({ content: 'x'.repeat(2001) })

    expect(empty.status).toBe(400)
    expect(overlong.status).toBe(400)
    expect(prisma.booking.findUnique).not.toHaveBeenCalled()
  })

  it('allows only the receiver to mark a message read', async () => {
    vi.mocked(prisma.message.findUnique).mockResolvedValueOnce(messageRecord() as never)
    vi.mocked(prisma.message.update).mockResolvedValueOnce(messageRecord({ readAt: now }) as never)

    const response = await request(app)
      .patch('/api/messages/message-1/read')
      .set(authHeader('helper-1', 'HELPER'))

    expect(response.status).toBe(200)
    expect(response.body.message.readAt).toBe(now.toISOString())
  })

  it('allows only the sender to edit a message', async () => {
    vi.mocked(prisma.message.findUnique).mockResolvedValueOnce(messageRecord() as never)

    const response = await request(app)
      .patch('/api/messages/message-1')
      .set(authHeader('helper-1', 'HELPER'))
      .send({ content: 'Changed' })

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('MESSAGE_NOT_FOUND')
    expect(prisma.message.update).not.toHaveBeenCalled()
  })

  it('does not allow administrators to use participant message routes', async () => {
    const response = await request(app)
      .get('/api/bookings/booking-1/messages')
      .set(authHeader('admin-1', 'ADMIN'))

    expect(response.status).toBe(403)
    expect(prisma.booking.findUnique).not.toHaveBeenCalled()
  })

  it('does not allow suspended users to send messages', async () => {
    const response = await request(app)
      .post('/api/bookings/booking-1/messages')
      .set(authHeader('family-1', 'FAMILY', 'SUSPENDED'))
      .send({ content: 'Hello' })

    expect(response.status).toBe(403)
    expect(response.body.error.code).toBe('ACCOUNT_SUSPENDED')
    expect(prisma.message.create).not.toHaveBeenCalled()
  })

  it('rejects client-controlled sender and receiver identifiers', async () => {
    const response = await request(app)
      .post('/api/bookings/booking-1/messages')
      .set(authHeader('family-1'))
      .send({ content: 'Hello', senderId: 'admin-1', receiverId: 'admin-2' })

    expect(response.status).toBe(400)
    expect(prisma.message.create).not.toHaveBeenCalled()
  })

  it('returns a cursor for the next message page', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({ familyId: 'family-1', helperId: 'helper-1' } as never)
    vi.mocked(prisma.message.findMany).mockResolvedValueOnce([
      messageRecord({ id: 'message-2' }),
      messageRecord({ id: 'message-1' }),
    ] as never)

    const response = await request(app)
      .get('/api/bookings/booking-1/messages?limit=1')
      .set(authHeader('family-1'))

    expect(response.status).toBe(200)
    expect(response.body.nextCursor).toBe('message-2')
    expect(prisma.message.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 2 }))
  })

  it('rejects a cursor from another booking', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({ familyId: 'family-1', helperId: 'helper-1' } as never)
    vi.mocked(prisma.message.findFirst).mockResolvedValueOnce(null)

    const response = await request(app)
      .get('/api/bookings/booking-1/messages?cursor=foreign-message')
      .set(authHeader('family-1'))

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('INVALID_MESSAGE_CURSOR')
    expect(prisma.message.findMany).not.toHaveBeenCalled()
  })

  it('rejects read marking by the sender', async () => {
    vi.mocked(prisma.message.findUnique).mockResolvedValueOnce(messageRecord() as never)

    const response = await request(app)
      .patch('/api/messages/message-1/read')
      .set(authHeader('family-1'))

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('MESSAGE_NOT_FOUND')
    expect(prisma.message.update).not.toHaveBeenCalled()
  })

  it('rejects edits after the configured mutation window', async () => {
    vi.mocked(prisma.message.findUnique).mockResolvedValueOnce(
      messageRecord({ createdAt: new Date(0) }) as never,
    )

    const response = await request(app)
      .patch('/api/messages/message-1')
      .set(authHeader('family-1'))
      .send({ content: 'Changed' })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('MESSAGE_MUTATION_WINDOW_EXPIRED')
    expect(prisma.message.update).not.toHaveBeenCalled()
  })

  it('soft-deletes a message for its sender and returns redacted content', async () => {
    vi.mocked(prisma.message.findUnique).mockResolvedValueOnce(messageRecord() as never)
    vi.mocked(prisma.message.update).mockResolvedValueOnce(
      messageRecord({ deletedAt: now }) as never,
    )

    const response = await request(app)
      .delete('/api/messages/message-1')
      .set(authHeader('family-1'))

    expect(response.status).toBe(200)
    expect(response.body.message.content).toBe('[Message deleted]')
    expect(prisma.message.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { deletedAt: expect.any(Date) },
    }))
  })
})
