import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { detail, listMine, statement } from '../modules/disputes/dispute.participant.controller.js'
import { disputeSubmissionLimiter } from '../modules/disputes/dispute.rate-limit.js'

export const disputeRouter = Router()

disputeRouter.use(authenticate)
disputeRouter.get('/me', listMine)
disputeRouter.get('/:disputeId', detail)
disputeRouter.post('/:disputeId/statement', disputeSubmissionLimiter, statement)
