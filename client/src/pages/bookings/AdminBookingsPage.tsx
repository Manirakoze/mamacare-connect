import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { getAdminBookings } from '../../api/booking-api'
import { BookingCard } from '../../components/bookings/BookingCard'
import { BookingFilters } from '../../components/bookings/BookingFilters'
import type { BookingFilters as Filters } from '../../types/booking'

export function AdminBookingsPage() {
  const [filters, setFilters] = useState<Filters>({ page: 1, pageSize: 20 })
  const query = useQuery({ queryKey: ['admin-bookings', filters], queryFn: () => getAdminBookings(filters) })
  return <section className="booking-page"><p className="eyebrow">Administration</p><h2>All bookings</h2><BookingFilters values={filters} onChange={setFilters} />{query.isPending ? <p>Loading bookings…</p> : null}{query.isError ? <div role="alert" className="empty-state">Unable to load bookings. <button onClick={() => void query.refetch()}>Retry</button></div> : null}<div className="booking-grid">{query.data?.items.map((booking) => <BookingCard key={booking.id} booking={booking} role="ADMIN" />)}</div>{query.data ? <nav className="pagination"><button className="button button--secondary" disabled={filters.page <= 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Previous</button><span>Page {filters.page} of {query.data.pagination.totalPages}</span><button className="button button--secondary" disabled={filters.page >= query.data.pagination.totalPages} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next</button></nav> : null}</section>
}
