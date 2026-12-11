import { Link } from 'react-router-dom'
import type { Incident } from '../../types/incident'
import { IncidentStatusBadge } from './IncidentStatusBadge'
export function IncidentCard({ incident, to }: { incident: Incident; to?: string }) {
  return <article className="trust-card"><div className="button-row"><div><p className="eyebrow">{incident.type.replaceAll('_', ' ')}</p><h3>{incident.title}</h3></div><IncidentStatusBadge status={incident.status} /></div><p>{incident.description}</p><div className="trust-meta"><span>Priority: {incident.priority}</span><time>{new Date(incident.createdAt).toLocaleDateString()}</time></div>{to ? <Link className="text-link" to={to}>View report</Link> : null}</article>
}
