import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.js'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.tokens.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    helperProfile: {
      findUnique: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findFirst: vi.fn(),
    },
    service: { findMany: vi.fn() },
    refreshToken: {},
    helperService: { deleteMany: vi.fn(), createMany: vi.fn() },
    availability: { deleteMany: vi.fn(), createMany: vi.fn() },
    $transaction: vi.fn(),
  },
}))

function authHeader(role: 'FAMILY' | 'HELPER' | 'ADMIN') {
  vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
    id: `${role.toLowerCase()}-user`,
    role,
    status: 'ACTIVE',
  } as never)
  return { Authorization: `Bearer ${createAccessToken(`${role.toLowerCase()}-user`, role)}` }
}

describe('helper routes', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requires helper authentication', async () => {
    expect((await request(app).get('/api/helpers/me')).status).toBe(401)
  })

  it('rejects non-helper roles', async () => {
    const response = await request(app).get('/api/helpers/me').set(authHeader('FAMILY'))
    expect(response.status).toBe(403)
  })

  it('validates partial profile updates', async () => {
    const response = await request(app)
      .patch('/api/helpers/me')
      .set(authHeader('HELPER'))
      .send({})
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('rejects duplicate services', async () => {
    const response = await request(app)
      .put('/api/helpers/me/services')
      .set(authHeader('HELPER'))
      .send({
        services: [
          { serviceId: 'service-1', customHourlyRate: 25 },
          { serviceId: 'service-1', customHourlyRate: 30 },
        ],
      })
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('rejects inverted availability windows', async () => {
    const response = await request(app)
      .put('/api/helpers/me/availability')
      .set(authHeader('HELPER'))
      .send({
        availability: [{ dayOfWeek: 'MONDAY', startTime: '17:00', endTime: '09:00' }],
      })
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('allows public helper search with validated filters', async () => {
    vi.mocked(prisma.$transaction).mockResolvedValueOnce([[], 0] as never)
    const response = await request(app).get('/api/helpers?city=Ottawa&page=1&pageSize=12')
    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      success: true,
      data: [],
      pagination: { page: 1, pageSize: 12, totalItems: 0, totalPages: 1 },
    })
  })

  it('returns only approved active public helper details', async () => {
    vi.mocked(prisma.helperProfile.findFirst).mockResolvedValueOnce(null as never)
    const response = await request(app).get('/api/helpers/missing')
    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('HELPER_NOT_FOUND')
  })

  it('returns the public service catalog without authentication', async () => {
    vi.mocked(prisma.service.findMany).mockResolvedValueOnce([
      { id: 'service-1', slug: 'laundry-and-folding', name: 'Laundry and Folding', description: 'Laundry support.' },
    ] as never)
    const response = await request(app).get('/api/services')
    expect(response.status).toBe(200)
    expect(response.body.services).toHaveLength(1)
  })

  it('rejects approval and verification status fields', async () => {
    const response = await request(app)
      .patch('/api/helpers/me')
      .set(authHeader('HELPER'))
      .send({ bio: 'A useful helper biography.', approvalStatus: 'APPROVED' })
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })
})
