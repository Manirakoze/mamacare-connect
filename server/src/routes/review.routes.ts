import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { remove, reply, update } from '../modules/reviews/review.secure.controller.js'

export const reviewRouter = Router()

reviewRouter.use(authenticate)
reviewRouter.patch('/:reviewId', authorize('FAMILY'), update)
reviewRouter.post('/:reviewId/reply', authorize('HELPER'), reply)
reviewRouter.delete('/:reviewId', authorize('FAMILY'), remove)
