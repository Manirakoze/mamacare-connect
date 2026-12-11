import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getBooking } from '../../api/booking-api'
import { createDispute } from '../../api/dispute-api'
import { DisputeForm } from '../../components/disputes/DisputeForm'
export function OpenDisputePage() {
  const { bookingId = '' } = useParams()
  const navigate = useNavigate()
  const booking = useQuery({ queryKey: ['booking', 'dispute', bookingId], queryFn: () => getBooking(bookingId), enabled: Boolean(bookingId) })
  const mutation = useMutation({ mutationFn: (input: Parameters<typeof createDispute>[1]) => createDispute(bookingId, input), onSuccess: (dispute) => navigate(`/disputes/${dispute.id}`, { state: { submitted: true } }) })
  if (booking.isPending) return <p role="status">Checking booking dispute eligibility…</p>
  if (booking.isError) return <div className="empty-state" role="alert"><h2>Booking unavailable</h2><p>{booking.error instanceof Error ? booking.error.message : 'Unable to load booking.'}</p><Link className="button button--secondary" to="/family/bookings">Back to bookings</Link></div>
  return <section className="trust-page trust-page--narrow"><p className="eyebrow">Booking concern</p><h2>Open a dispute</h2><p>Booking: <strong>{booking.data.service.name}</strong> · {new Date(booking.data.startsAt).toLocaleDateString()}</p><p>Provide a factual account of the disagreement. Both participants may add their own statement for review.</p><DisputeForm disabled={mutation.isPending} onSubmit={(input) => mutation.mutateAsync(input).then(() => undefined)} />{mutation.isError ? <p className="form-error" role="alert">{mutation.error instanceof Error ? mutation.error.message : 'Unable to open dispute.'}</p> : null}</section>
}
