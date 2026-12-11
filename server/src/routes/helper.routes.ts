import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { validate } from '../middleware/validate.js'
import {
  getHelper,
  getMyCompletion,
  getMyProfile,
  listHelpers,
  patchMyProfile,
  replaceMyAvailability,
  replaceMyServices,
} from '../modules/helpers/helper.controller.js'
import {
  helperAvailabilitySchema,
  helperProfilePatchSchema,
  helperSearchSchema,
  helperServicesSchema,
} from '../modules/helpers/helper.schemas.js'
import { list as listReviews } from '../modules/reviews/review.controller.js'

export const helperRouter = Router()

helperRouter.get('/', validate(helperSearchSchema, 'query'), listHelpers)

helperRouter.use('/me', authenticate, authorize('HELPER'))
helperRouter.get('/me', getMyProfile)
helperRouter.patch('/me', validate(helperProfilePatchSchema), patchMyProfile)
helperRouter.put('/me/services', validate(helperServicesSchema), replaceMyServices)
helperRouter.put('/me/availability', validate(helperAvailabilitySchema), replaceMyAvailability)
helperRouter.get('/me/completion', getMyCompletion)

helperRouter.get('/:helperId/reviews', listReviews)
helperRouter.get('/:helperId', getHelper)
