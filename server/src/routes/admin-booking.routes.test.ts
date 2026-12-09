import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.js'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.tokens.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    booking: { findMany: vi.fn(), count: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    notification: { createMany: vi.fn() },
    refreshToken: {},
    $transaction: vi.fn(),
  },
}))

function authHeader(role: 'FAMILY' | 'HELPER' | 'ADMIN') {
  vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: `${role}-user`, role, status: 'ACTIVE' } as never)
  return { Authorization: `Bearer ${createAccessToken(`${role}-user`, role)}` }
}

describe('admin booking routes', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each(['GET', 'PATCH'])('requires an administrator for %s endpoints', async (method) => {
    const requestBuilder = method === 'GET'
      ? request(app).get('/api/admin/bookings')
      : request(app).patch('/api/admin/bookings/booking-1/cancel')
    const response = await requestBuilder.set(authHeader('FAMILY'))
    expect(response.status).toBe(403)
  })

  it.each(['cancel', 'dispute'])('requires an audited reason for %s', async (action) => {
    const response = await request(app)
      .patch(`/api/admin/bookings/booking-1/${action}`)
      .set(authHeader('ADMIN'))
      .send({})
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })
})
