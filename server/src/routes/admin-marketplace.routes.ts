import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validate } from '../middleware/validate.js'
import {
  approveHelper,
  getHelperReview,
  listHelpersForReview,
  rejectHelper,
  suspendHelper,
  updateHelperStatus,
} from '../modules/admin/admin-helper.controller.js'
import { approvalSchema, helperReviewReasonSchema } from '../modules/admin/admin-helper.schemas.js'

export const adminMarketplaceRouter = Router()
export const adminHelperRouter = Router()

adminMarketplaceRouter.use(authenticate, authorize('ADMIN'))
adminMarketplaceRouter.get('/helpers', listHelpersForReview)
adminMarketplaceRouter.patch(
  '/helpers/:helperId/status',
  validate(approvalSchema),
  updateHelperStatus,
)

adminHelperRouter.use(authenticate, authorize('ADMIN'))
adminHelperRouter.get('/helpers/pending', listHelpersForReview)
adminHelperRouter.get('/helpers/:helperId', getHelperReview)
adminHelperRouter.patch('/helpers/:helperId/approve', approveHelper)
adminHelperRouter.patch(
  '/helpers/:helperId/reject',
  validate(helperReviewReasonSchema),
  rejectHelper,
)
adminHelperRouter.patch(
  '/helpers/:helperId/suspend',
  validate(helperReviewReasonSchema),
  suspendHelper,
)
