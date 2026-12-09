import type { BookingStatus, UserRole } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { canTransition } from './booking.transitions.js'
import type { BookingAction } from './booking.transitions.js'

interface TransitionContext {
  status: BookingStatus
  role: UserRole
  startsAt: Date
  actorId: string
  familyId: string
  helperId: string
  now?: Date
}

const cancelNoticeMs = 24 * 60 * 60 * 1000

export function resolveBookingTransition(action: BookingAction, context: TransitionContext, reason?: string): BookingStatus {
  const { status, role, startsAt, actorId, familyId, helperId } = context
  if (role === 'ADMIN') throw new AppError('Use the administrator transition endpoint.', 403, 'FORBIDDEN')
  const isFamily = actorId === familyId
  const isHelper = actorId === helperId
  if (!isFamily && !isHelper) throw new AppError('You are not a participant in this booking.', 403, 'FORBIDDEN')
  const target = actionTarget(action)
  if (!canTransition(status, target)) invalidTransition(action, status)
  if (action !== 'CANCEL' && !isHelper) invalidTransition(action, status)
  if (action === 'START' && startsAt > (context.now ?? new Date())) {
    throw new AppError('A booking cannot start before its scheduled time.', 409, 'BOOKING_NOT_STARTED')
  }
  if (action === 'CANCEL' && !isFamily) invalidTransition(action, status)
  if (action === 'CANCEL' && status === 'ACCEPTED' && startsAt.getTime() - (context.now ?? new Date()).getTime() < cancelNoticeMs) {
    throw new AppError('Accepted bookings require at least 24 hours of cancellation notice.', 409, 'CANCELLATION_WINDOW_CLOSED')
  }
  if (action === 'DECLINE' && !reason?.trim()) {
    throw new AppError('A decline reason is required.', 400, 'DECLINE_REASON_REQUIRED')
  }
  return target
}

function actionTarget(action: BookingAction): BookingStatus {
  const targets: Record<BookingAction, BookingStatus> = { ACCEPT: 'ACCEPTED', DECLINE: 'DECLINED', START: 'IN_PROGRESS', COMPLETE: 'COMPLETED', CANCEL: 'CANCELLED' }
  return targets[action]
}

function invalidTransition(action: BookingAction, status: BookingStatus): never {
  throw new AppError(`Cannot ${action.toLowerCase()} a ${status.toLowerCase()} booking.`, 409, 'INVALID_STATUS_TRANSITION')
}
