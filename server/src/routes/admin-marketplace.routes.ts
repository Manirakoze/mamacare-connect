import { Router } from 'express'
import { AppError } from '../lib/app-error.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { approvalSchema } from '../modules/marketplace/marketplace.schemas.js'
import { listPendingHelpers, reviewHelper } from '../modules/marketplace/marketplace.service.js'

export const adminMarketplaceRouter = Router()

adminMarketplaceRouter.use(authenticate, authorize('ADMIN'))

adminMarketplaceRouter.get('/helpers', async (_req, res) => {
  res.status(200).json({ helpers: await listPendingHelpers() })
})

adminMarketplaceRouter.patch('/helpers/:helperId/status', async (req, res) => {
  if (!req.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  const input = approvalSchema.parse(req.body)
  res.status(200).json(await reviewHelper(req.params.helperId, req.auth.userId, input.status))
})
