import type { BookingStatus, UserRole } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'

export type BookingAction = 'ACCEPT' | 'DECLINE' | 'START' | 'COMPLETE' | 'CANCEL'

interface TransitionContext {
  status: BookingStatus
  role: UserRole
  startsAt: Date
  isFamily: boolean
  isHelper: boolean
  now?: Date
}

const CANCEL_NOTICE_MS = 24 * 60 * 60 * 1000

export function getNextBookingStatus(action: BookingAction, context: TransitionContext): BookingStatus {
  const { status, role, startsAt, isFamily, isHelper } = context
  const now = context.now ?? new Date()

  if (role === 'ADMIN') throw new AppError('Administrators cannot mutate booking workflow states.', 403, 'FORBIDDEN')
  if (!isFamily && !isHelper) throw new AppError('You are not a participant in this booking.', 403, 'FORBIDDEN')

  if (action === 'ACCEPT') {
    if (!isHelper || !canTransition(status, 'ACCEPTED')) return invalidTransition(action, status)
    return 'ACCEPTED'
  }
  if (action === 'DECLINE') {
    if (!isHelper || !canTransition(status, 'DECLINED')) return invalidTransition(action, status)
    return 'DECLINED'
  }
  if (action === 'START') {
    if (!isHelper || !canTransition(status, 'IN_PROGRESS')) return invalidTransition(action, status)
    if (startsAt > now) throw new AppError('A booking cannot start before its scheduled time.', 409, 'BOOKING_NOT_STARTED')
    return 'IN_PROGRESS'
  }
  if (action === 'COMPLETE') {
    if (!isHelper || !canTransition(status, 'COMPLETED')) return invalidTransition(action, status)
    return 'COMPLETED'
  }
  if (action === 'CANCEL') {
    if (!isFamily || !canTransition(status, 'CANCELLED')) return invalidTransition(action, status)
    if (status === 'ACCEPTED' && startsAt.getTime() - now.getTime() < CANCEL_NOTICE_MS) {
      throw new AppError('Accepted bookings require at least 24 hours of cancellation notice.', 409, 'CANCELLATION_WINDOW_CLOSED')
    }
    return 'CANCELLED'
  }

  return invalidTransition(action, status)
}

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return (allowedTransitions[from] as readonly BookingStatus[]).includes(to)
}

function invalidTransition(action: BookingAction, status: BookingStatus): never {
  throw new AppError(`Cannot ${action.toLowerCase()} a ${status.toLowerCase()} booking.`, 409, 'INVALID_STATUS_TRANSITION')
}

export const allowedTransitions = {
  PENDING: ['ACCEPTED', 'DECLINED', 'CANCELLED'],
  ACCEPTED: ['IN_PROGRESS', 'CANCELLED', 'DISPUTED'],
  DECLINED: [],
  CANCELLED: [],
  IN_PROGRESS: ['COMPLETED', 'DISPUTED'],
  COMPLETED: ['DISPUTED'],
  DISPUTED: [],
} as const satisfies Record<BookingStatus, readonly BookingStatus[]>
