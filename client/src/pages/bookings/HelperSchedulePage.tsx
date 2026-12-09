import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { getHelperBookings } from '../../api/booking-api'
import { BookingCard } from '../../components/bookings/BookingCard'

export function HelperSchedulePage() {
  const [page, setPage] = useState(1)
  const query = useQuery({ queryKey: ['helper-schedule', page], queryFn: () => getHelperBookings({ page, pageSize: 20, status: 'ACCEPTED', mode: 'upcoming' }) })
  return <section className="booking-page"><p className="eyebrow">Helper schedule</p><h2>Upcoming bookings</h2>{query.isPending ? <p>Loading schedule…</p> : null}{query.isError ? <p role="alert" className="form-error">Unable to load schedule.</p> : null}{query.data?.items.length === 0 ? <div className="empty-state">No upcoming bookings.</div> : null}<div className="booking-grid">{query.data?.items.map((booking) => <BookingCard key={booking.id} booking={booking} role="HELPER" />)}</div>{query.data ? <nav className="pagination"><button className="button button--secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {page} of {query.data.pagination.totalPages}</span><button className="button button--secondary" disabled={page >= query.data.pagination.totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></nav> : null}</section>
}
