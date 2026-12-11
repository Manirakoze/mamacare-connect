import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { create, list, remove, reply, update } from '../modules/reviews/review.secure.controller.js'
import { reviewSubmissionLimiter } from '../modules/reviews/review.rate-limit.js'

export const secureReviewRouter = Router()

secureReviewRouter.post(
  '/bookings/:bookingId/review',
  authenticate,
  authorize('FAMILY'),
  reviewSubmissionLimiter,
  create,
)
secureReviewRouter.get('/helpers/:helperId/reviews', list)
secureReviewRouter.patch('/reviews/:reviewId', authenticate, authorize('FAMILY'), update)
secureReviewRouter.post('/reviews/:reviewId/reply', authenticate, authorize('HELPER'), reply)
secureReviewRouter.delete('/reviews/:reviewId', authenticate, authorize('FAMILY'), remove)
