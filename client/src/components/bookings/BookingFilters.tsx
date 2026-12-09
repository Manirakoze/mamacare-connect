import type { BookingFilters as Filters, BookingStatus } from '../../types/booking'

interface Props { values: Filters; onChange(filters: Filters): void }
const statuses: BookingStatus[] = ['PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'IN_PROGRESS', 'COMPLETED', 'DISPUTED']
export function BookingFilters({ values, onChange }: Props) {
  return <form className="booking-filters" onSubmit={(event) => event.preventDefault()}><label>Status<select value={values.status ?? ''} onChange={(event) => onChange({ ...values, page: 1, ...(event.target.value ? { status: event.target.value as BookingStatus } : { status: undefined }) })}><option value="">All statuses</option>{statuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></label><label>Time range<select value={values.mode ?? ''} onChange={(event) => onChange({ ...values, page: 1, mode: event.target.value ? event.target.value as Filters['mode'] : undefined })}><option value="">All bookings</option><option value="upcoming">Upcoming</option><option value="past">Past</option></select></label><label>Page size<select value={values.pageSize ?? 20} onChange={(event) => onChange({ ...values, page: 1, pageSize: Number(event.target.value) })}><option value="10">10</option><option value="20">20</option><option value="50">50</option></select></label></form>
}
