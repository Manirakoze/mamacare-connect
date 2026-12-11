import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import { env } from '../../lib/env.js'

export const incidentMutationLimiter = rateLimit({
  windowMs: env.INCIDENT_SUBMISSION_WINDOW_MS,
  limit: env.INCIDENT_SUBMISSION_LIMIT,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (request) =>
    request.auth?.userId ?? (request.ip ? ipKeyGenerator(request.ip) : 'anonymous'),
  message: {
    error: {
      code: 'INCIDENT_RATE_LIMITED',
      message: 'Too many incident requests. Please wait and try again.',
    },
  },
})
