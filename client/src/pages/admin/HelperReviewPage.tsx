import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { getHelperForReview } from '../../api/admin-helper-api'
import { ApprovalChecklist } from '../../components/admin/ApprovalChecklist'
import { HelperReviewPanel } from '../../components/admin/HelperReviewPanel'

export function HelperReviewPage() {
  const { helperId = '' } = useParams()
  const query = useQuery({ queryKey: ['admin-helper', helperId], queryFn: () => getHelperForReview(helperId), enabled: Boolean(helperId) })
  if (query.isPending) return <p>Loading helper review…</p>
  if (query.isError) return <p role="alert" className="form-error">Unable to load helper review.</p>
  const helper = query.data
  return <section className="helper-page"><p className="eyebrow">Private administrator review</p><h2>{helper.firstName} {helper.lastName}</h2><div className="review-layout"><div className="helper-panel"><h3>Profile</h3><p>{helper.bio}</p><dl><div><dt>City</dt><dd>{helper.city}</dd></div><div><dt>Rate</dt><dd>${helper.hourlyRate}</dd></div><div><dt>Services</dt><dd>{helper.services.length}</dd></div><div><dt>Availability periods</dt><dd>{helper.availability.length}</dd></div></dl><ApprovalChecklist helper={helper} /></div><HelperReviewPanel helper={helper} /></div></section>
}
