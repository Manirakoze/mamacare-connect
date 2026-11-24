import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app } from '../app.js'

describe('auth routes', () => {
  it('rejects invalid registration input with clear validation details', async () => {
    const response = await request(app).post('/api/auth/register').send({
      email: 'invalid-email',
      password: 'weak',
      role: 'ADMIN',
      firstName: '',
      lastName: '',
      phone: '',
    })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
    expect(response.body.error.message).toBe('Request validation failed.')
  })

  it('requires a bearer token for the current-user endpoint', async () => {
    const response = await request(app).get('/api/auth/me')

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('ACCESS_TOKEN_REQUIRED')
  })

  it('requires a refresh cookie to refresh a session', async () => {
    const response = await request(app).post('/api/auth/refresh')

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('REFRESH_TOKEN_REQUIRED')
  })

  it('logs out idempotently and clears the refresh cookie', async () => {
    const response = await request(app).post('/api/auth/logout')

    expect(response.status).toBe(204)
    expect(response.headers['set-cookie']?.[0]).toContain('mamacare_refresh=')
    expect(response.headers['set-cookie']?.[0]).toContain('Expires=Thu, 01 Jan 1970')
  })
})
