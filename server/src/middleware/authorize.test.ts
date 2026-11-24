import type { NextFunction, Request, Response } from 'express'
import { describe, expect, it, vi } from 'vitest'
import { AppError } from '../lib/app-error.js'
import { authorize } from './authorize.js'

describe('authorize middleware', () => {
  it('allows an approved role', () => {
    const req = { auth: { userId: 'user-123', role: 'ADMIN' } } as Request
    const next = vi.fn<(error?: unknown) => void>()

    authorize('ADMIN')(req, {} as Response, next as NextFunction)

    expect(next).toHaveBeenCalledWith()
  })

  it('rejects a role without permission', () => {
    const req = { auth: { userId: 'user-123', role: 'FAMILY' } } as Request
    const next = vi.fn<(error?: unknown) => void>()

    authorize('ADMIN')(req, {} as Response, next as NextFunction)

    const error = next.mock.calls[0]?.[0]
    expect(error).toBeInstanceOf(AppError)
    expect(error).toMatchObject({ statusCode: 403, code: 'FORBIDDEN' })
  })
})
