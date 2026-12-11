import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { createIncident } from '../../api/incident-api'
import { getBooking } from '../../api/booking-api'
import { IncidentForm } from '../../components/incidents/IncidentForm'
export function ReportIncidentPage() {
  const { bookingId = '' } = useParams()
  const navigate = useNavigate()
  const booking = useQuery({ queryKey: ['booking', 'incident', bookingId], queryFn: () => getBooking(bookingId), enabled: Boolean(bookingId) })
  const mutation = useMutation({ mutationFn: (input: Parameters<typeof createIncident>[1]) => createIncident(bookingId, input), onSuccess: ({ incident }) => navigate(`/incidents/${incident.id}`, { state: { incidentReference: incident.id, submitted: true } }) })
  if (booking.isPending) return <p role="status">Checking booking access…</p>
  if (booking.isError) return <div className="empty-state" role="alert"><h2>Booking unavailable</h2><p>{booking.error instanceof Error ? booking.error.message : 'You cannot report an incident for this booking.'}</p><Link className="button button--secondary" to="/bookings">Back to bookings</Link></div>
  return <section className="trust-page trust-page--narrow"><p className="eyebrow">Safety reporting</p><h2>Report an incident</h2><p>Booking: <strong>{booking.data.service.name}</strong> · {new Date(booking.data.startsAt).toLocaleDateString()}</p><p>Describe what happened. Reports are reviewed, but this form is not monitored as an emergency channel.</p><IncidentForm bookingId={bookingId} disabled={mutation.isPending} onSubmit={(input) => mutation.mutateAsync(input).then(() => undefined)} />{mutation.isError ? <p className="form-error" role="alert">{mutation.error instanceof Error ? mutation.error.message : 'Unable to submit incident.'}</p> : null}</section>
}
