import type { BookingStatus } from '../../types/booking'

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <span className={`booking-status booking-status--${status.toLowerCase()}`}>{status.replaceAll('_', ' ')}</span>
}
