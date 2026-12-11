import type { BookingStatus } from '@prisma/client'
import { env } from '../../lib/env.js'

export const disputeSubmissionPeriodDays = env.DISPUTE_SUBMISSION_PERIOD_DAYS

const permittedStatuses = new Set<BookingStatus>([
  'ACCEPTED',
  'IN_PROGRESS',
  'COMPLETED',
  'DISPUTED',
])

export function mayDisputeBooking(status: BookingStatus): boolean {
  return permittedStatuses.has(status)
}
