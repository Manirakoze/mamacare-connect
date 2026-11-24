import { Router } from 'express'
import { AppError } from '../lib/app-error.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { helperProfileSchema, helperSearchSchema } from '../modules/marketplace/marketplace.schemas.js'
import { getApprovedHelper, listServices, searchHelpers, updateHelperProfile } from '../modules/marketplace/marketplace.service.js'

export const marketplaceRouter = Router()

marketplaceRouter.get('/services', async (_req, res) => {
  res.status(200).json({ services: await listServices() })
})

marketplaceRouter.get('/helpers', authenticate, authorize('FAMILY', 'ADMIN'), async (req, res) => {
  const filters = helperSearchSchema.parse(req.query)
  res.status(200).json(await searchHelpers(filters))
})

marketplaceRouter.get('/helpers/:helperId', authenticate, authorize('FAMILY', 'ADMIN'), async (req, res) => {
  const helperId = typeof req.params.helperId === 'string' ? req.params.helperId : ''
  res.status(200).json({ helper: await getApprovedHelper(helperId) })
})

marketplaceRouter.put('/me/profile', authenticate, authorize('HELPER'), async (req, res) => {
  if (!req.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  const input = helperProfileSchema.parse(req.body)
  res.status(200).json({ helper: await updateHelperProfile(req.auth.userId, input) })
})
