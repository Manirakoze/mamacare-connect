import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { getFamilyBookings } from '../../api/booking-api'
import { BookingCard } from '../../components/bookings/BookingCard'
import { BookingFilters } from '../../components/bookings/BookingFilters'
import type { BookingFilters as Filters } from '../../types/booking'

export function FamilyBookingsPage() {
  const [params, setParams] = useSearchParams()
  const filters: Filters = { page: Math.max(1, Number(params.get('page') ?? 1)), pageSize: Number(params.get('pageSize') ?? 20), ...(params.get('status') ? { status: params.get('status') as Filters['status'] } : {}), ...(params.get('mode') ? { mode: params.get('mode') as Filters['mode'] } : {}) }
  const query = useQuery({ queryKey: ['family-bookings', filters], queryFn: () => getFamilyBookings(filters) })
  const update = (next: Filters) => { const nextParams = new URLSearchParams(); Object.entries(next).forEach(([key, value]) => value !== undefined && nextParams.set(key, String(value))); setParams(nextParams) }
  const tabs = [
    ['pending', { status: 'PENDING' as const, mode: undefined }],
    ['upcoming', { status: undefined, mode: 'upcoming' as const }],
    ['completed', { status: 'COMPLETED' as const, mode: undefined }],
    ['cancelled', { status: 'CANCELLED' as const, mode: undefined }],
  ] as const
  return <section className="booking-page"><p className="eyebrow">Family bookings</p><h2>Your bookings</h2><nav className="booking-tabs" aria-label="Booking status filters">{tabs.map(([label, tab]) => <button type="button" key={label} className={filters.status === tab.status && filters.mode === tab.mode ? 'is-active' : ''} onClick={() => update({ page: 1, pageSize: filters.pageSize, ...tab })}>{label}</button>)}</nav><BookingFilters values={filters} onChange={update} />{query.isPending ? <p>Loading bookings…</p> : null}{query.isError ? <div role="alert" className="empty-state"><p>Unable to load bookings.</p><button className="button button--primary" onClick={() => void query.refetch()}>Retry</button></div> : null}{query.data?.items.length === 0 ? <div className="empty-state">No bookings match these filters.</div> : null}<div className="booking-grid">{query.data?.items.map((booking) => <BookingCard key={booking.id} booking={booking} role="FAMILY" />)}</div>{query.data ? <nav className="pagination" aria-label="Booking pages"><button className="button button--secondary" disabled={filters.page <= 1} onClick={() => update({ ...filters, page: filters.page - 1 })}>Previous</button><span>Page {filters.page} of {query.data.pagination.totalPages}</span><button className="button button--secondary" disabled={filters.page >= query.data.pagination.totalPages} onClick={() => update({ ...filters, page: filters.page + 1 })}>Next</button></nav> : null}</section>
}
