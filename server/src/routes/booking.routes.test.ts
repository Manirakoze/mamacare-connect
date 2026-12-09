import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.js'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.tokens.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    familyProfile: { findUnique: vi.fn() },
    helperProfile: { findUnique: vi.fn(), findFirst: vi.fn() },
    booking: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn(), findUnique: vi.fn(), update: vi.fn(), create: vi.fn() },
    refreshToken: {},
    $transaction: vi.fn(),
  },
}))

function authHeader(role: 'FAMILY' | 'HELPER') {
  vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: `${role}-user`, role, status: 'ACTIVE' } as never)
  return { Authorization: `Bearer ${createAccessToken(`${role}-user`, role)}` }
}

describe('booking routes', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requires family authorization to list family bookings', async () => {
    const response = await request(app).get('/api/bookings/family').set(authHeader('HELPER'))
    expect(response.status).toBe(403)
  })

  it('requires authentication for booking detail', async () => {
    expect((await request(app).get('/api/bookings/booking-1')).status).toBe(401)
  })

  it('requires a cancellation reason', async () => {
    const response = await request(app)
      .patch('/api/bookings/booking-1/cancel')
      .set(authHeader('FAMILY'))
      .send({})
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('rejects non-helpers from the helper booking list', async () => {
    const response = await request(app).get('/api/bookings/helper').set(authHeader('FAMILY'))
    expect(response.status).toBe(403)
  })

  it.each(['accept', 'decline', 'start', 'complete'])('rejects family access to helper %s action', async (action) => {
    const response = await request(app)
      .patch(`/api/bookings/booking-1/${action}`)
      .set(authHeader('FAMILY'))
      .send({})
    expect(response.status).toBe(403)
  })
})
