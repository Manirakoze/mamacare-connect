import type { IncidentStatus } from '../../types/incident'
export function IncidentStatusBadge({ status }: { status: IncidentStatus }) {
  return <span className={`status-pill status-pill--${status.toLowerCase()}`}>{status.replaceAll('_', ' ')}</span>
}
