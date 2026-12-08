import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getMyHelperCompletion, getMyHelperProfile } from '../../api/helper-api'
import { ProfileCompletion } from '../../components/helpers/ProfileCompletion'
import { VerificationStatusCard } from '../../components/helpers/VerificationStatusCard'

export function HelperProfileSummaryPage() {
  const profile = useQuery({ queryKey: ['helper-me'], queryFn: getMyHelperProfile })
  const completion = useQuery({ queryKey: ['helper-completion'], queryFn: getMyHelperCompletion })
  if (profile.isPending || completion.isPending) return <p>Loading profile summary…</p>
  if (profile.isError || completion.isError) return <p role="alert" className="form-error">Unable to load profile summary.</p>
  const helper = profile.data
  return (
    <section className="helper-page">
      <p className="eyebrow">Profile summary</p><h2>{helper.firstName} {helper.lastName}</h2>
      <div className="status-pill">Approval: {helper.approvalStatus}</div>
      {helper.approvalStatus !== 'APPROVED' ? <p className="approval-notice">This profile is not publicly visible until administrator approval.</p> : null}
      <div className="summary-grid">
        <section className="helper-panel"><h3>Marketplace details</h3><p>{helper.bio || 'Biography not added.'}</p><dl className="summary-list"><div><dt>City</dt><dd>{helper.city || 'Not provided'}</dd></div><div><dt>Experience</dt><dd>{helper.yearsOfExperience ?? 0} years</dd></div><div><dt>General rate</dt><dd>{helper.hourlyRate === null ? 'Not set' : `$${helper.hourlyRate.toFixed(2)}/hour`}</dd></div><div><dt>Languages</dt><dd>{helper.languages.join(', ') || 'None added'}</dd></div><div><dt>Services</dt><dd>{helper.services.length}</dd></div><div><dt>Availability periods</dt><dd>{helper.availability.length}</dd></div></dl></section>
        <div><ProfileCompletion completion={completion.data} /><VerificationStatusCard helper={helper} /></div>
      </div>
      <div className="button-row"><Link className="button button--primary" to="/helper/profile">Edit profile</Link><Link className="button button--secondary" to="/helper/services">Manage services</Link><Link className="button button--secondary" to="/helper/availability">Manage availability</Link></div>
    </section>
  )
}
