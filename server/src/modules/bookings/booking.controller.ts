import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import { adminBookingActionSchema, bookingActionSchema, bookingCancelSchema, bookingDeclineSchema, bookingListSchema, createBookingSchema } from './booking.schemas.js'
import { createBooking, getAdminBooking, getBooking, listAdminBookings, listBookings, transitionAdminBooking, transitionBooking } from './booking.service.js'
import type { BookingAction } from './booking.transitions.js'

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  return req.auth
}
function bookingId(req: Request): string {
  const value = req.params.bookingId
  if (typeof value !== 'string' || !value) throw new AppError('Booking ID is required.', 400, 'INVALID_BOOKING_ID')
  return value
}

export async function create(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req)
  res.status(201).json({ booking: await createBooking(auth.userId, createBookingSchema.parse(req.body)) })
}
export async function list(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req)
  const query = bookingListSchema.parse(req.query)
  res.status(200).json(await listBookings(auth.userId, auth.role, query))
}
export async function listFamily(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req)
  res.status(200).json(await listBookings(auth.userId, 'FAMILY', bookingListSchema.parse(req.query)))
}
export async function listHelper(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req)
  res.status(200).json(await listBookings(auth.userId, 'HELPER', bookingListSchema.parse(req.query)))
}
export async function detail(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req)
  res.status(200).json({ booking: await getBooking(bookingId(req), auth.userId, auth.role) })
}
export function transition(action: BookingAction) {
  return async (req: Request, res: Response): Promise<void> => {
    const auth = requireAuth(req)
    const schema = action === 'CANCEL' ? bookingCancelSchema : action === 'DECLINE' ? bookingDeclineSchema : bookingActionSchema
    const { reason } = schema.parse(req.body)
    res.status(200).json({ booking: await transitionBooking(bookingId(req), auth.userId, auth.role, action, reason) })
  }
}
export async function listForAdmin(req: Request, res: Response): Promise<void> {
  const query = bookingListSchema.parse(req.query)
  res.status(200).json(await listAdminBookings(query))
}
export async function detailForAdmin(req: Request, res: Response): Promise<void> {
  res.status(200).json({ booking: await getAdminBooking(bookingId(req)) })
}
export function transitionForAdmin(status: 'CANCELLED' | 'DISPUTED') {
  return async (req: Request, res: Response): Promise<void> => {
    const auth = requireAuth(req)
    const { reason } = adminBookingActionSchema.parse(req.body)
    res.status(200).json({ booking: await transitionAdminBooking(bookingId(req), auth.userId, status, reason) })
  }
}
