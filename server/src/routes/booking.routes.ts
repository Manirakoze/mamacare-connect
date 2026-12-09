import rateLimit from 'express-rate-limit'
import { Router } from 'express'
import { AppError } from '../lib/app-error.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { create, detail, list, listFamily, listHelper, transition } from '../modules/bookings/booking.controller.js'
import { listNotifications } from '../modules/bookings/booking.service.js'
import type { BookingAction } from '../modules/bookings/booking.transitions.js'

const bookingMutationLimiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => req.auth?.userId ?? req.ip ?? 'anonymous',
  message: { error: { code: 'BOOKING_RATE_LIMITED', message: 'Too many booking requests. Please wait and try again.' } },
})

export const bookingRouter = Router()
bookingRouter.use(authenticate)
bookingRouter.use(['/','/:bookingId/accept','/:bookingId/decline','/:bookingId/start','/:bookingId/complete','/:bookingId/cancel'], bookingMutationLimiter)

bookingRouter.post('/', authorize('FAMILY'), create)
bookingRouter.get('/', authorize('FAMILY', 'HELPER'), (req, res) => list(req, res))
bookingRouter.get('/family', authorize('FAMILY'), listFamily)
bookingRouter.get('/helper', authorize('HELPER'), listHelper)

for (const [path, action] of [
  ['accept', 'ACCEPT'], ['decline', 'DECLINE'], ['start', 'START'], ['complete', 'COMPLETE'], ['cancel', 'CANCEL'],
] as const satisfies ReadonlyArray<readonly [string, BookingAction]>) {
  bookingRouter.patch(`/:bookingId/${path}`, authorize(...(path === 'cancel' ? (['FAMILY', 'HELPER'] as const) : (['HELPER'] as const))), transition(action))
}

bookingRouter.get('/notifications', authenticate, async (req, res) => {
  if (!req.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  res.status(200).json({ notifications: await listNotifications(req.auth.userId) })
})

bookingRouter.get('/:bookingId', authorize('FAMILY', 'HELPER'), detail)
