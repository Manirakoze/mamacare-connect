import { Router } from 'express'
import { AppError } from '../lib/app-error.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { bookingActionSchema, bookingListSchema, createBookingSchema } from '../modules/bookings/booking.schemas.js'
import { createBooking, listBookings, listNotifications, transitionBooking } from '../modules/bookings/booking.service.js'
import type { BookingAction } from '../modules/bookings/booking.transitions.js'

export const bookingRouter = Router()
bookingRouter.use(authenticate)

bookingRouter.post('/', authorize('FAMILY'), async (req, res) => {
  if (!req.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  const input = createBookingSchema.parse(req.body)
  res.status(201).json({ booking: await createBooking(req.auth.userId, input) })
})

bookingRouter.get('/', authorize('FAMILY', 'HELPER'), async (req, res) => {
  if (!req.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  const query = bookingListSchema.parse(req.query)
  res.status(200).json(await listBookings(req.auth.userId, req.auth.role, query.page, query.pageSize, query.status))
})

for (const [path, action] of [
  ['accept', 'ACCEPT'], ['decline', 'DECLINE'], ['start', 'START'], ['complete', 'COMPLETE'], ['cancel', 'CANCEL'],
] as const satisfies ReadonlyArray<readonly [string, BookingAction]>) {
  bookingRouter.patch(`/:bookingId/${path}`, authorize('FAMILY', 'HELPER'), async (req, res) => {
    if (!req.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
    const bookingId = typeof req.params.bookingId === 'string' ? req.params.bookingId : ''
    const { reason } = bookingActionSchema.parse(req.body)
    res.status(200).json({ booking: await transitionBooking(bookingId, req.auth.userId, req.auth.role, action, reason) })
  })
}

bookingRouter.get('/notifications', authenticate, async (req, res) => {
  if (!req.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  res.status(200).json({ notifications: await listNotifications(req.auth.userId) })
})
