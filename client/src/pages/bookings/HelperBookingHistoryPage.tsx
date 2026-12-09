import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { getHelperBookings } from '../../api/booking-api'
import { BookingCard } from '../../components/bookings/BookingCard'
import type { BookingStatus } from '../../types/booking'

const historyStatuses = ['COMPLETED', 'CANCELLED', 'DECLINED', 'DISPUTED'] as const
export function HelperBookingHistoryPage() {
  const [status, setStatus] = useState<BookingStatus>('COMPLETED')
  const [page, setPage] = useState(1)
  const query = useQuery({ queryKey: ['helper-history', status, page], queryFn: () => getHelperBookings({ page, pageSize: 20, status, mode: 'past' }) })
  return <section className="booking-page"><p className="eyebrow">Booking history</p><h2>Past helper bookings</h2><div className="booking-tabs" role="tablist" aria-label="History status">{historyStatuses.map((item) => <button type="button" role="tab" aria-selected={status === item} className={status === item ? 'is-active' : ''} key={item} onClick={() => { setStatus(item); setPage(1) }}>{item.toLowerCase()}</button>)}</div>{query.isPending ? <p>Loading history…</p> : null}{query.isError ? <div role="alert" className="empty-state">Unable to load history. <button onClick={() => void query.refetch()}>Retry</button></div> : null}{query.data?.items.length === 0 ? <div className="empty-state">No {status.toLowerCase()} bookings.</div> : null}<div className="booking-grid">{query.data?.items.map((booking) => <BookingCard key={booking.id} booking={booking} role="HELPER" />)}</div>{query.data ? <nav className="pagination" aria-label="Booking history pages"><button className="button button--secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {page} of {query.data.pagination.totalPages}</span><button className="button button--secondary" disabled={page >= query.data.pagination.totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></nav> : null}</section>
}
