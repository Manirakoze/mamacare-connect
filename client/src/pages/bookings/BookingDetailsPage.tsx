import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation, useParams, Link } from 'react-router-dom'
import { actOnBooking, adminActOnBooking, getAdminBooking, getBooking } from '../../api/booking-api'
import { MessageThread } from '../../components/messaging/MessageThread'
import { useAuth } from '../../hooks/useAuth'
import { BookingActionPanel } from '../../components/bookings/BookingActionPanel'
import { BookingPriceSummary } from '../../components/bookings/BookingPriceSummary'
import { BookingStatusBadge } from '../../components/bookings/BookingStatusBadge'
import { BookingTimeline } from '../../components/bookings/BookingTimeline'

export function BookingDetailsPage() {
  const { bookingId = '' } = useParams()
  const { user } = useAuth()
  const client = useQueryClient()
  const location = useLocation()
  const created = Boolean((location.state as { created?: boolean } | null)?.created)
  const reviewSubmitted = Boolean((location.state as { reviewSubmitted?: boolean } | null)?.reviewSubmitted)
  const query = useQuery({ queryKey: ['booking', user?.role, bookingId], queryFn: () => user?.role === 'ADMIN' ? getAdminBooking(bookingId) : getBooking(bookingId), enabled: Boolean(bookingId && user) })
  const action = useMutation({ mutationFn: ({ action, reason }: { action: 'accept' | 'decline' | 'start' | 'complete' | 'cancel' | 'dispute'; reason?: string }) => action === 'dispute' ? adminActOnBooking(bookingId, 'dispute', reason ?? '') : user?.role === 'ADMIN' && action === 'cancel' ? adminActOnBooking(bookingId, 'cancel', reason ?? '') : actOnBooking(bookingId, action, reason), onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['booking'] })
      void client.invalidateQueries({ queryKey: ['helper-requests'] })
      void client.invalidateQueries({ queryKey: ['helper-schedule'] })
      void client.invalidateQueries({ queryKey: ['helper-history'] })
      void client.invalidateQueries({ queryKey: ['family-bookings'] })
      void client.invalidateQueries({ queryKey: ['admin-bookings'] })
    } })
  if (query.isPending) return <p>Loading booking…</p>
  if (query.isError) return <div className="empty-state" role="alert"><h3>Booking unavailable</h3><p>{query.error instanceof Error ? query.error.message : 'Unable to load booking.'}</p><button className="button button--primary" onClick={() => void query.refetch()}>Retry</button></div>
  const booking = query.data
  return <article className="booking-page">{created ? <p className="success-banner" role="status">Booking requested successfully. The server-calculated price is shown below.</p> : null}{reviewSubmitted ? <p className="success-banner" role="status">Your review was submitted successfully. Thank you for your feedback.</p> : null}<div className="booking-details__heading"><div><p className="eyebrow">{booking.service.name}</p><h2>Booking details</h2></div><BookingStatusBadge status={booking.status} /></div><div className="booking-details-grid"><div className="helper-panel"><h3>Schedule</h3><p>{new Date(booking.startsAt).toLocaleString()} – {new Date(booking.endsAt).toLocaleString()}</p><h3>Service address</h3><p>{booking.addressLine1 ? `${booking.addressLine1}, ${booking.city}${booking.postalCode ? ` ${booking.postalCode}` : ''}` : 'Address remains private until acceptance.'}</p><h3>Participants</h3><p>Family: {booking.family.firstName} {booking.family.lastName}<br />Helper: {booking.helper.firstName} {booking.helper.lastName}</p><h3>Instructions</h3><p>{booking.notes || 'No special instructions.'}</p></div><div><BookingPriceSummary booking={booking} /><BookingTimeline history={booking.statusHistory} /></div></div>{user ? <BookingActionPanel booking={booking} role={user.role} busy={action.isPending} onAction={(next, reason) => action.mutate({ action: next, ...(reason ? { reason } : {}) })} /> : null}{user?.role !== 'ADMIN' ? <div className="button-row"><Link className="button button--secondary" to={`/bookings/${booking.id}/report-incident`}>Report incident</Link><Link className="button button--secondary" to={`/bookings/${booking.id}/open-dispute`}>Open dispute</Link></div> : null}
  <div className="booking-placeholder-grid"><section className="helper-panel"><MessageThread bookingId={booking.id} /></section><section className="helper-panel"><h3>Review</h3>{booking.review ? <article className="trust-card"><strong aria-label={`${booking.review.rating} out of 5 stars`}>{'★'.repeat(booking.review.rating)}{'☆'.repeat(5 - booking.review.rating)}</strong>{booking.review.comment ? <p>{booking.review.comment}</p> : <p className="muted">No written comment.</p>}{booking.review.helperReply ? <blockquote><strong>Helper response</strong><p>{booking.review.helperReply}</p></blockquote> : null}<time>{new Date(booking.review.createdAt).toLocaleDateString()}</time></article> : user?.role === 'FAMILY' && booking.status === 'COMPLETED' ? <><p>Share useful, respectful feedback about your completed service.</p><Link to={`/bookings/${booking.id}/review`} className="button button--primary">Leave a Review</Link></> : <p>Reviews become available after a family completes a booking.</p>}</section></div>
  {action.isError ? <p role="alert" className="form-error">{action.error instanceof Error ? `${action.error.message} Refresh the page if this booking changed in another session.` : 'Booking action failed.'}</p> : null}
</article>
}
