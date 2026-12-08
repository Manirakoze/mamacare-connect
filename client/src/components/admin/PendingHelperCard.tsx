import { Link } from 'react-router-dom'
import type { PendingHelper } from '../../api/admin-helper-api'

export function PendingHelperCard({ helper }: { helper: PendingHelper }) {
  return <article className="helper-card"><div><p className="eyebrow">{helper.approvalStatus}</p><h3>{helper.firstName} {helper.lastName}</h3><p>{helper.city ?? 'Location missing'} · {helper.yearsExperience} years</p><Link className="button button--secondary" to={`/admin/helpers/${helper.id}`}>Review profile</Link></div></article>
}
