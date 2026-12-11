import { Link } from 'react-router-dom'
import type { Dispute } from '../../types/dispute'
export function DisputeCard({ dispute, to }: { dispute: Dispute; to?: string }) {
  return <article className="trust-card"><div className="button-row"><div><p className="eyebrow">Booking dispute</p><h3>{dispute.reason.slice(0, 72)}{dispute.reason.length > 72 ? '…' : ''}</h3></div><span className={`status-pill status-pill--${dispute.status.toLowerCase()}`}>{dispute.status.replaceAll('_', ' ')}</span></div><p>{dispute.reason}</p><time>{new Date(dispute.createdAt).toLocaleDateString()}</time>{to ? <Link className="text-link" to={to}>View dispute</Link> : null}</article>
}
