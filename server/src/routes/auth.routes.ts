import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { AppError } from '../lib/app-error.js'
import { prisma } from '../lib/prisma.js'
import { authenticate } from '../middleware/authenticate.js'
import {
  clearRefreshCookie,
  REFRESH_TOKEN_COOKIE,
  setRefreshCookie,
} from '../modules/auth/auth.cookies.js'
import { loginSchema, registerSchema } from '../modules/auth/auth.schemas.js'
import {
  loginUser,
  registerUser,
  revokeRefreshToken,
  rotateRefreshToken,
} from '../modules/auth/auth.service.js'

export const authRouter = Router()

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_AUTH_ATTEMPTS',
      message: 'Too many authentication attempts. Please try again later.',
    },
  },
})

authRouter.post('/register', authRateLimiter, async (req, res) => {
  const input = registerSchema.parse(req.body)
  const result = await registerUser(input)
  setRefreshCookie(res, result.refreshToken)
  res.status(201).json({ accessToken: result.accessToken, user: result.user })
})

authRouter.post('/login', authRateLimiter, async (req, res) => {
  const input = loginSchema.parse(req.body)
  const result = await loginUser(input)
  setRefreshCookie(res, result.refreshToken)
  res.status(200).json({ accessToken: result.accessToken, user: result.user })
})

authRouter.post('/refresh', authRateLimiter, async (req, res) => {
  const token = readRefreshToken(req.cookies)
  const result = await rotateRefreshToken(token)
  setRefreshCookie(res, result.refreshToken)
  res.status(200).json({ accessToken: result.accessToken, user: result.user })
})

authRouter.post('/logout', async (req, res) => {
  const token = req.cookies?.[REFRESH_TOKEN_COOKIE] as unknown
  if (typeof token === 'string') {
    await revokeRefreshToken(token)
  }
  clearRefreshCookie(res)
  res.sendStatus(204)
})

authRouter.get('/me', authenticate, async (req, res) => {
  if (!req.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }

  const user = await prisma.user.findUnique({
    where: { id: req.auth.userId },
    select: { id: true, email: true, role: true, status: true, createdAt: true },
  })
  if (!user) {
    throw new AppError('Authenticated user no longer exists.', 401, 'INVALID_ACCESS_TOKEN')
  }

  res.status(200).json({ user })
})

function readRefreshToken(cookies: Record<string, unknown>): string {
  const token = cookies[REFRESH_TOKEN_COOKIE]
  if (typeof token !== 'string') {
    throw new AppError('A refresh token cookie is required.', 401, 'REFRESH_TOKEN_REQUIRED')
  }
  return token
}
