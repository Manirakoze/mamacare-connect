import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { authenticate } from '../../middleware/authenticate.js'
import { validate } from '../../middleware/validate.js'
import { AUTH_RATE_LIMIT_MAX_ATTEMPTS, AUTH_RATE_LIMIT_WINDOW_MS } from './auth.constants.js'
import { getCurrentUser, login, logout, refresh, register } from './auth.controller.js'
import { loginSchema, registerSchema } from './auth.schemas.js'

export const authRouter = Router()

const authRateLimiter = rateLimit({
  windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
  limit: AUTH_RATE_LIMIT_MAX_ATTEMPTS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_AUTH_ATTEMPTS',
      message: 'Too many authentication attempts. Please try again later.',
    },
  },
})

authRouter.post('/register', authRateLimiter, validate(registerSchema), register)
authRouter.post('/login', authRateLimiter, validate(loginSchema), login)
authRouter.post('/refresh', authRateLimiter, refresh)
authRouter.post('/logout', logout)
authRouter.get('/me', authenticate, getCurrentUser)
