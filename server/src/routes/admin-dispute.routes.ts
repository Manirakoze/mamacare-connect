import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import {
  assign,
  close,
  detail,
  list,
  resolve,
  status,
} from '../modules/disputes/dispute.controller.js'

const disputeMutationLimiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (request) =>
    request.auth?.userId ?? (request.ip ? ipKeyGenerator(request.ip) : 'anonymous'),
})

export const adminDisputeRouter = Router()
adminDisputeRouter.use(authenticate, authorize('ADMIN'))
adminDisputeRouter.get('/', list)
adminDisputeRouter.get('/:disputeId', detail)
adminDisputeRouter.patch('/:disputeId/assign', disputeMutationLimiter, assign)
adminDisputeRouter.patch('/:disputeId/status', disputeMutationLimiter, status)
adminDisputeRouter.patch('/:disputeId/resolve', disputeMutationLimiter, resolve)
adminDisputeRouter.patch('/:disputeId/close', disputeMutationLimiter, close)
