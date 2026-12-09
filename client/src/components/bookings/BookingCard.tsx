import { Link } from 'react-router-dom'
import type { Booking } from '../../types/booking'
import type { UserRole } from '../../types/auth'
import { BookingStatusBadge } from './BookingStatusBadge'

export function BookingCard({ booking, role }: { booking: Booking; role: UserRole }) {
  const other = role === 'HELPER' ? booking.family : booking.helper
  const displayAddress = booking.addressLine1 ? `${booking.addressLine1}, ${booking.city}` : `${booking.city} area — precise address hidden until acceptance`
  const earnings = role === 'HELPER' ? `$${booking.subtotal.toFixed(2)} expected earnings` : `$${booking.total.toFixed(2)} total`
  return <article className="booking-card"><div className="booking-card__heading"><div><p className="eyebrow">{booking.service.name}</p><h3>With {other.firstName} {other.lastName}</h3></div><BookingStatusBadge status={booking.status} /></div><p>{new Date(booking.startsAt).toLocaleString()} · {booking.durationMinutes / 60} hours</p><p className="booking-card__address">{displayAddress}</p><div className="booking-card__footer"><strong>{earnings}</strong><Link className="button button--secondary" to={`/bookings/${booking.id}`}>View details</Link></div></article>
}
