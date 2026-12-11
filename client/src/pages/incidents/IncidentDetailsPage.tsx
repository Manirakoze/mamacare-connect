import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useParams, useLocation } from 'react-router-dom'
import { getIncident, respondToIncident } from '../../api/incident-api'
import { IncidentStatusBadge } from '../../components/incidents/IncidentStatusBadge'
import { incidentResponseSchema } from '../../schemas/incident-schema'
export function IncidentDetailsPage() {
  const { incidentId = '' } = useParams()
  const client = useQueryClient()
  const location = useLocation()
  const submittedReference = (location.state as { incidentReference?: string; submitted?: boolean } | null)?.incidentReference
  const query = useQuery({ queryKey: ['incident', incidentId], queryFn: () => getIncident(incidentId) })
  const form = useForm<{ message: string }>({ resolver: zodResolver(incidentResponseSchema) })
  const mutation = useMutation({ mutationFn: (message: string) => respondToIncident(incidentId, message), onSuccess: () => { form.reset(); void client.invalidateQueries({ queryKey: ['incident', incidentId] }) } })
  if (query.isPending) return <p>Loading incident…</p>
  if (query.isError) return <p className="form-error" role="alert">Unable to load incident.</p>
  const incident = query.data.incident
  const canRespond = incident.status !== 'RESOLVED' && incident.status !== 'CLOSED'
  return <article className="trust-page">
    {submittedReference ? <p className="success-banner" role="status">Incident submitted. Reference: <strong>{submittedReference}</strong>. This report is not monitored in real time.</p> : null}
    <div className="button-row"><div><p className="eyebrow">{incident.type.replaceAll('_', ' ')}</p><h2>{incident.title}</h2></div><IncidentStatusBadge status={incident.status} /></div>
    <p className="safety-notice">{query.data.emergencyNotice}</p>
    <section className="trust-card"><h3>Description</h3><p>{incident.description}</p><p>Priority: {incident.priority}</p></section>
    {incident.resolution ? <section className="trust-card"><h3>Resolution</h3><p>{incident.resolution}</p></section> : null}
    <section className="trust-card"><h3>Public responses</h3>{incident.responses.length ? incident.responses.map((item) => <blockquote key={item.id}><p>{item.message}</p><time>{new Date(item.createdAt).toLocaleString()}</time></blockquote>) : <p className="muted">No responses yet.</p>}{canRespond ? <form className="trust-form" onSubmit={form.handleSubmit(({ message }) => mutation.mutate(message))}><label>Additional information<textarea rows={4} maxLength={5_000} {...form.register('message')} /></label><button className="button button--primary" disabled={mutation.isPending}>Add response</button></form> : null}</section>
    <p className="form-note">Incident reference: {incident.id}</p>
  </article>
}
