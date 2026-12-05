import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../lib/app-error.js'
import { prisma } from '../lib/prisma.js'
import { verifyAccessToken } from '../modules/auth/auth.tokens.js'
import { AUTH_COOKIE_NAME } from '../modules/auth/auth.constants.js'
import { getCookieToken } from '../modules/auth/auth.utils.js'

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const authorization = req.header('authorization')
  const token =
    authorization?.startsWith('Bearer ')
      ? authorization.slice('Bearer '.length)
      : getCookieToken(req.cookies as Record<string, unknown>)

  if (!token) {
    next(new AppError(`An access token is required in ${AUTH_COOKIE_NAME} or Authorization.`, 401, 'ACCESS_TOKEN_REQUIRED'))
    return
  }

  try {
    const payload = verifyAccessToken(token)
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true, status: true },
    })

    if (!user) {
      next(new AppError('Authenticated user no longer exists.', 401, 'INVALID_ACCESS_TOKEN'))
      return
    }
    if (user.status === 'SUSPENDED') {
      next(new AppError('This account is suspended.', 403, 'ACCOUNT_SUSPENDED'))
      return
    }

    req.auth = { userId: user.id, role: user.role }
    next()
  } catch {
    next(new AppError('Access token is invalid or expired.', 401, 'INVALID_ACCESS_TOKEN'))
  }
}
