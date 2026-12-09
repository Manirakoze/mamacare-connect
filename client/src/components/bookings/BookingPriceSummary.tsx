import type { Booking } from '../../types/booking'

export function BookingPriceSummary({ booking }: { booking: Pick<Booking, 'hourlyRate' | 'durationMinutes' | 'subtotal' | 'platformFee' | 'total'> }) {
  return <dl className="price-summary"><div><dt>Hourly rate</dt><dd>${booking.hourlyRate.toFixed(2)}</dd></div><div><dt>Duration</dt><dd>{booking.durationMinutes / 60} hours</dd></div><div><dt>Subtotal</dt><dd>${booking.subtotal.toFixed(2)}</dd></div><div><dt>Platform fee</dt><dd>${booking.platformFee.toFixed(2)}</dd></div><div className="price-summary__total"><dt>Total</dt><dd>${booking.total.toFixed(2)}</dd></div></dl>
}
