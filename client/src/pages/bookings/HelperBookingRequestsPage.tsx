import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { actOnBooking, getHelperBookings } from '../../api/booking-api'
import { BookingCard } from '../../components/bookings/BookingCard'
import type { BookingFilters } from '../../types/booking'

export function HelperBookingRequestsPage() {
  const [params, setParams] = useSearchParams()
  const filters: BookingFilters = { page: Math.max(1, Number(params.get('page') ?? 1)), pageSize: 20, status: 'PENDING' }
  const query = useQuery({ queryKey: ['helper-requests', filters], queryFn: () => getHelperBookings(filters) })
  const client = useQueryClient()
  const [declineId, setDeclineId] = useState<string | null>(null)
  const [declineReason, setDeclineReason] = useState('')
  const mutation = useMutation({
    mutationFn: ({ id, action, reason }: { id: string; action: 'accept' | 'decline'; reason?: string }) => actOnBooking(id, action, reason),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['helper-requests'] })
      void client.invalidateQueries({ queryKey: ['helper-schedule'] })
      void client.invalidateQueries({ queryKey: ['booking'] })
    },
  })
  return <section className="booking-page"><p className="eyebrow">Helper requests</p><h2>New booking requests</h2><p>Accepting confirms you are available. The family’s precise address remains hidden until acceptance.</p>{query.isPending ? <p>Loading requests…</p> : null}{query.isError ? <div className="empty-state" role="alert">Unable to load requests. <button onClick={() => void query.refetch()}>Retry</button></div> : null}{query.data?.items.length === 0 ? <div className="empty-state">No pending booking requests.</div> : null}<div className="booking-grid">{query.data?.items.map((booking) => <div key={booking.id}><BookingCard booking={booking} role="HELPER" /><div className="button-row"><button className="button button--primary" disabled={mutation.isPending} onClick={() => { if (window.confirm('Accept this booking and confirm your availability?')) mutation.mutate({ id: booking.id, action: 'accept' }) }}>Accept request</button><button className="button button--secondary danger" disabled={mutation.isPending} onClick={() => setDeclineId(booking.id)}>Decline</button></div></div>)}</div>{declineId ? <div className="dialog-backdrop"><section className="dialog" role="dialog" aria-modal="true" aria-labelledby="decline-title"><h3 id="decline-title">Decline booking request</h3><label className="form-field">Reason<textarea minLength={3} value={declineReason} onChange={(event) => setDeclineReason(event.target.value)} /></label><div className="button-row"><button className="button button--secondary" onClick={() => setDeclineId(null)}>Keep request</button><button className="button button--primary" disabled={declineReason.trim().length < 3 || mutation.isPending} onClick={() => { mutation.mutate({ id: declineId, action: 'decline', reason: declineReason.trim() }); setDeclineId(null); setDeclineReason('') }}>Submit decline</button></div></section></div> : null}
  {mutation.isError ? <p role="alert" className="form-error">{mutation.error instanceof Error ? mutation.error.message : 'Booking changed in another session. Refresh and try again.'}</p> : null}
  {query.data && query.data.pagination.totalPages > 1 ? <nav className="pagination"><button disabled={filters.page <= 1} onClick={() => setParams({ page: String(filters.page - 1) })}>Previous</button><button disabled={filters.page >= query.data.pagination.totalPages} onClick={() => setParams({ page: String(filters.page + 1) })}>Next</button></nav> : null}</section>
}
