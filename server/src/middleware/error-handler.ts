import type { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'
import { AppError } from '../lib/app-error.js'
import { env } from '../lib/env.js'

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  void _next

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed.',
        details: err.issues,
      },
    })
    return
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    })
    return
  }

  const isProduction = env.NODE_ENV === 'production'
  const message = err instanceof Error ? err.message : 'Unknown server error'

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: isProduction ? 'An unexpected error occurred.' : message,
    },
  })
}
