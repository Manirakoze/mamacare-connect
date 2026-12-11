import { useQuery } from '@tanstack/react-query'
import { getMyIncidents } from '../../api/incident-api'
import { IncidentCard } from '../../components/incidents/IncidentCard'
export function MyIncidentsPage() {
  const query = useQuery({ queryKey: ['incidents'], queryFn: getMyIncidents })
  if (query.isPending) return <p>Loading incidents…</p>
  if (query.isError) return <p className="form-error" role="alert">Unable to load incidents.</p>
  return <section className="trust-page"><p className="eyebrow">Safety reports</p><h2>My incidents</h2><p className="safety-notice" role="note">{query.data.emergencyNotice}</p><div className="trust-list">{query.data.incidents.length ? query.data.incidents.map((incident) => <IncidentCard key={incident.id} incident={incident} to={`/incidents/${incident.id}`} />) : <div className="empty-state"><h3>No incident reports</h3><p>Your submitted reports will appear here.</p></div>}</div></section>
}
