import type { NextFunction, Request, Response } from 'express'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.utils.js'
import { authenticate } from './authenticate.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
  },
}))

const findUnique = vi.mocked(prisma.user.findUnique)

describe('authenticate cookie middleware', () => {
  beforeEach(() => vi.clearAllMocks())

  it('authenticates an access token from the configured cookie', async () => {
    const token = createAccessToken('user-123', 'FAMILY')
    findUnique.mockResolvedValueOnce({ id: 'user-123', role: 'FAMILY', status: 'ACTIVE' } as never)
    const req = {
      header: vi.fn(() => undefined),
      cookies: { mamacare_access_token: token },
    } as unknown as Request
    const next = vi.fn<(error?: unknown) => void>()

    await authenticate(req, {} as Response, next as NextFunction)

    expect(req.auth).toEqual({ userId: 'user-123', role: 'FAMILY' })
    expect(next).toHaveBeenCalledWith()
  })

  it('rejects a suspended authenticated account', async () => {
    const token = createAccessToken('user-123', 'HELPER')
    findUnique.mockResolvedValueOnce({ id: 'user-123', role: 'HELPER', status: 'SUSPENDED' } as never)
    const req = {
      header: vi.fn(() => undefined),
      cookies: { mamacare_access_token: token },
    } as unknown as Request
    const next = vi.fn<(error?: unknown) => void>()

    await authenticate(req, {} as Response, next as NextFunction)

    expect(next.mock.calls[0]?.[0]).toMatchObject({ statusCode: 403, code: 'ACCOUNT_SUSPENDED' })
  })
})
