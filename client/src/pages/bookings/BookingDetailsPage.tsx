import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation, useParams } from 'react-router-dom'
import { actOnBooking, adminActOnBooking, getAdminBooking, getBooking } from '../../api/booking-api'
import { BookingActionPanel } from '../../components/bookings/BookingActionPanel'
import { BookingPriceSummary } from '../../components/bookings/BookingPriceSummary'
import { BookingStatusBadge } from '../../components/bookings/BookingStatusBadge'
import { BookingTimeline } from '../../components/bookings/BookingTimeline'
import { useAuth } from '../../hooks/useAuth'

export function BookingDetailsPage() {
  const { bookingId = '' } = useParams()
  const { user } = useAuth()
  const client = useQueryClient()
  const location = useLocation()
  const created = Boolean((location.state as { created?: boolean } | null)?.created)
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
  return <article className="booking-page">{created ? <p className="success-banner" role="status">Booking requested successfully. The server-calculated price is shown below.</p> : null}<div className="booking-details__heading"><div><p className="eyebrow">{booking.service.name}</p><h2>Booking details</h2></div><BookingStatusBadge status={booking.status} /></div><div className="booking-details-grid"><div className="helper-panel"><h3>Schedule</h3><p>{new Date(booking.startsAt).toLocaleString()} – {new Date(booking.endsAt).toLocaleString()}</p><h3>Service address</h3><p>{booking.addressLine1 ? `${booking.addressLine1}, ${booking.city}${booking.postalCode ? ` ${booking.postalCode}` : ''}` : 'Address remains private until acceptance.'}</p><h3>Participants</h3><p>Family: {booking.family.firstName} {booking.family.lastName}<br />Helper: {booking.helper.firstName} {booking.helper.lastName}</p><h3>Instructions</h3><p>{booking.notes || 'No special instructions.'}</p></div><div><BookingPriceSummary booking={booking} /><BookingTimeline history={booking.statusHistory} /></div></div>{user ? <BookingActionPanel booking={booking} role={user.role} busy={action.isPending} onAction={(next, reason) => action.mutate({ action: next, ...(reason ? { reason } : {}) })} /> : null}{user?.role === 'ADMIN' && booking.status !== 'DISPUTED' ? <button className="button button--secondary danger" onClick={() => { const reason = window.prompt('Dispute reason (10+ characters):')?.trim(); if (reason && reason.length >= 10) action.mutate({ action: 'dispute', reason }) }}>Mark as disputed</button> : null}
  <div className="booking-placeholder-grid"><section className="helper-panel"><h3>Messaging</h3><p>Participant messaging is planned for a later phase. No messages are stored here yet.</p></section><section className="helper-panel"><h3>Review</h3><p>{booking.status === 'COMPLETED' ? 'Review eligibility and submission will be available in a later phase.' : 'Reviews become available after successful completion.'}</p></section></div>
  {action.isError ? <p role="alert" className="form-error">{action.error instanceof Error ? `${action.error.message} Refresh the page if this booking changed in another session.` : 'Booking action failed.'}</p> : null}
</article>
}
