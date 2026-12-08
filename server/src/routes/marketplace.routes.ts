import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validate } from '../middleware/validate.js'
import {
  getHelper,
  listHelpers,
  updateMyHelperProfile,
} from '../modules/helpers/helper.controller.js'
import {
  helperProfileSchema,
  helperSearchSchema,
} from '../modules/helpers/helper.schemas.js'
import { listServices } from '../modules/services/service.controller.js'

export const marketplaceRouter = Router()

marketplaceRouter.get('/services', listServices)
marketplaceRouter.get(
  '/helpers',
  authenticate,
  authorize('FAMILY', 'ADMIN'),
  validate(helperSearchSchema, 'query'),
  listHelpers,
)
marketplaceRouter.get(
  '/helpers/:helperId',
  authenticate,
  authorize('FAMILY', 'ADMIN'),
  getHelper,
)
marketplaceRouter.put(
  '/me/profile',
  authenticate,
  authorize('HELPER'),
  validate(helperProfileSchema),
  updateMyHelperProfile,
)
