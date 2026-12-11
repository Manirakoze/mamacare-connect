import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { hide, restore, list } from '../modules/reviews/review.moderation.controller.js'

const reviewModerationLimiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (request) =>
    request.auth?.userId ?? (request.ip ? ipKeyGenerator(request.ip) : 'anonymous'),
})

export const adminReviewRouter = Router()

adminReviewRouter.use(authenticate, authorize('ADMIN'))
adminReviewRouter.use(reviewModerationLimiter)
adminReviewRouter.get('/', list)
adminReviewRouter.patch('/:reviewId/hide', hide)
adminReviewRouter.patch('/:reviewId/restore', restore)
