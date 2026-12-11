import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import { env } from '../../lib/env.js'

export const messageSubmissionLimiter = rateLimit({
  windowMs: env.MESSAGE_SUBMISSION_WINDOW_MS,
  limit: env.MESSAGE_SUBMISSION_LIMIT,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.auth?.userId ?? (req.ip ? ipKeyGenerator(req.ip) : 'anonymous'),
  message: {
    error: {
      code: 'MESSAGE_RATE_LIMITED',
      message: 'Too many messages submitted. Please wait and try again.',
    },
  },
})
