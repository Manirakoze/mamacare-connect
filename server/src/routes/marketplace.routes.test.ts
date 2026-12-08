import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.js'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.tokens.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    helperProfile: { findMany: vi.fn(), count: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    service: { findMany: vi.fn() },
    refreshToken: {},
    $transaction: vi.fn(),
  },
}))

const userFindUnique = vi.mocked(prisma.user.findUnique)

function authHeader(role: 'FAMILY' | 'HELPER' | 'ADMIN') {
  const userId = `${role.toLowerCase()}-user`
  userFindUnique.mockResolvedValueOnce({ id: userId, role, status: 'ACTIVE' } as never)
  return { Authorization: `Bearer ${createAccessToken(userId, role)}` }
}

describe('marketplace routes', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requires family or administrator authentication for helper search', async () => {
    expect((await request(app).get('/api/marketplace/helpers')).status).toBe(401)
  })

  it('rejects a helper from browsing helper search', async () => {
    const response = await request(app).get('/api/marketplace/helpers').set(authHeader('HELPER'))
    expect(response.status).toBe(403)
    expect(response.body.error.code).toBe('FORBIDDEN')
  })

  it('rejects non-admin users from helper approval routes', async () => {
    const response = await request(app)
      .get('/api/admin/marketplace/helpers')
      .set(authHeader('FAMILY'))
    expect(response.status).toBe(403)
    expect(response.body.error.code).toBe('FORBIDDEN')
  })

  it('protects pending helper reviews', async () => {
    const response = await request(app).get('/api/admin/helpers/pending')
    expect(response.status).toBe(401)
  })

  it('requires an audited rejection reason', async () => {
    const response = await request(app)
      .patch('/api/admin/helpers/helper-1/reject')
      .set(authHeader('ADMIN'))
      .send({})
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('requires an audited suspension reason', async () => {
    const response = await request(app)
      .patch('/api/admin/helpers/helper-1/suspend')
      .set(authHeader('ADMIN'))
      .send({ reason: 'short' })
    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('returns service categories without private profile data', async () => {
    vi.mocked(prisma.service.findMany).mockResolvedValueOnce([
      {
        id: 'service_meal_preparation',
        slug: 'meal-preparation',
        name: 'Meal Preparation',
        description: 'Preparing simple meals according to family instructions.',
      },
    ] as never)
    const response = await request(app).get('/api/marketplace/services')
    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      services: [
        {
          id: 'service_meal_preparation',
          slug: 'meal-preparation',
          name: 'Meal Preparation',
          description: 'Preparing simple meals according to family instructions.',
        },
      ],
    })
  })
})
