import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import { env } from '../../lib/env.js'

export const reviewSubmissionLimiter = rateLimit({
  windowMs: env.REVIEW_SUBMISSION_WINDOW_MS,
  limit: env.REVIEW_SUBMISSION_LIMIT,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (request) =>
    request.auth?.userId ?? (request.ip ? ipKeyGenerator(request.ip) : 'anonymous'),
  message: {
    error: {
      code: 'REVIEW_RATE_LIMITED',
      message: 'Too many review submissions. Please wait and try again.',
    },
  },
})
