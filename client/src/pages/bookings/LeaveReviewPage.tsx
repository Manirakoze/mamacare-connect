import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getBooking } from '../../api/booking-api'
import { createReview } from '../../api/review-api'
import { ReviewForm } from '../../components/reviews/ReviewForm'
import { useAuth } from '../../hooks/useAuth'

export function LeaveReviewPage() {
  const { bookingId = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const bookingQuery = useQuery({
    queryKey: ['booking', user?.role, bookingId],
    queryFn: () => getBooking(bookingId),
    enabled: Boolean(user && bookingId),
  })
  const mutation = useMutation({
    mutationFn: (input: Parameters<typeof createReview>[1]) => createReview(bookingId, input),
    onSuccess: () => navigate(`/bookings/${bookingId}`, { state: { reviewSubmitted: true }, replace: true }),
  })

  if (bookingQuery.isPending) return <p role="status">Checking booking review eligibility…</p>
  if (bookingQuery.isError) return <div className="empty-state" role="alert"><h2>Review unavailable</h2><p>{bookingQuery.error instanceof Error ? bookingQuery.error.message : 'Unable to load this booking.'}</p><Link className="button button--secondary" to="/family/bookings">Back to bookings</Link></div>

  const booking = bookingQuery.data
  if (booking.status !== 'COMPLETED' || booking.family.id !== user?.id) {
    return <section className="empty-state"><h2>Review not available yet</h2><p>Only the family associated with a completed booking can leave a review.</p><Link className="button button--secondary" to={`/bookings/${bookingId}`}>Back to booking</Link></section>
  }

  if (booking.review) {
    return <section className="empty-state"><h2>Review already submitted</h2><p>You have already reviewed this completed booking.</p><Link className="button button--secondary" to={`/bookings/${bookingId}`}>View your review</Link></section>
  }

  return <section className="trust-page trust-page--narrow"><Link className="text-link" to={`/bookings/${bookingId}`}>← Back to booking</Link><p className="eyebrow">Completed booking</p><h2>Leave a Review</h2><p>Review your experience with {booking.helper.firstName} for {booking.service.name}. Keep feedback respectful and do not include private contact or medical information.</p><div className="trust-card"><ReviewForm disabled={mutation.isPending} onSubmit={(input) => mutation.mutateAsync(input).then(() => undefined)} />{mutation.isError ? <p className="form-error" role="alert">{mutation.error instanceof Error ? mutation.error.message : 'Unable to submit review.'}</p> : null}</div></section>
}
