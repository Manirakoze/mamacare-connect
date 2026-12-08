import { useQuery } from '@tanstack/react-query'
import { getPendingHelpers } from '../../api/admin-helper-api'
import { PendingHelperCard } from '../../components/admin/PendingHelperCard'

export function PendingHelpersPage() {
  const query = useQuery({ queryKey: ['admin-helpers-pending'], queryFn: getPendingHelpers })
  return <section className="helper-page"><p className="eyebrow">Administrator review</p><h2>Pending helper profiles</h2>{query.isPending ? <p>Loading pending helpers…</p> : null}{query.isError ? <p role="alert" className="form-error">Unable to load pending helpers.</p> : null}{query.data?.length === 0 ? <div className="empty-state">No helpers are awaiting review.</div> : null}<div className="helper-grid">{query.data?.map((helper) => <PendingHelperCard key={helper.id} helper={helper} />)}</div></section>
}
