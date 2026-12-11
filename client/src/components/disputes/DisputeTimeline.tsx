import type { DisputeHistory } from '../../types/dispute'
export function DisputeTimeline({ history }: { history: DisputeHistory[] }) {
  return <ol className="trust-timeline">{history.map((item) => <li key={item.id}><strong>{item.toStatus.replaceAll('_', ' ')}</strong>{item.note ? <p>{item.note}</p> : null}<time>{new Date(item.createdAt).toLocaleString()}</time></li>)}</ol>
}
