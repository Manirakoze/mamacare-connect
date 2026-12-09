import rateLimit from 'express-rate-limit'
import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { detailForAdmin, listForAdmin, transitionForAdmin } from '../modules/bookings/booking.controller.js'

const adminBookingMutationLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => req.auth?.userId ?? req.ip ?? 'anonymous',
})

export const adminBookingRouter = Router()
adminBookingRouter.use(authenticate, authorize('ADMIN'))
adminBookingRouter.use('/:bookingId/cancel', adminBookingMutationLimiter)
adminBookingRouter.use('/:bookingId/dispute', adminBookingMutationLimiter)

adminBookingRouter.get('/', listForAdmin)
adminBookingRouter.get('/:bookingId', detailForAdmin)

for (const [path, status] of [
  ['cancel', 'CANCELLED'],
  ['dispute', 'DISPUTED'],
] as const) {
  adminBookingRouter.patch(`/:bookingId/${path}`, transitionForAdmin(status))
}
