import type { IncidentHistory } from '../../types/incident'
export function IncidentTimeline({ history }: { history: IncidentHistory[] }) {
  return <ol className="trust-timeline">{history.map((item) => <li key={item.id}><strong>{item.toStatus.replaceAll('_', ' ')}</strong>{item.note ? <p>{item.note}</p> : null}<time>{new Date(item.createdAt).toLocaleString()}</time></li>)}</ol>
}
