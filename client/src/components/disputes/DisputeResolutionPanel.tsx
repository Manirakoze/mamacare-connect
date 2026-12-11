import type { Dispute } from '../../types/dispute'
export function DisputeResolutionPanel({ dispute }: { dispute: Dispute }) {
  if (!dispute.resolution) return <aside className="trust-card"><h3>Resolution pending</h3><p>An administrator is reviewing this dispute.</p></aside>
  return <aside className="trust-card"><p className="eyebrow">Formal resolution</p><h3>{dispute.resolution.replaceAll('_', ' ')}</h3><p>{dispute.resolutionNotes}</p><p className="form-note">Refund processing is deferred until a separate payment phase is approved.</p></aside>
}
