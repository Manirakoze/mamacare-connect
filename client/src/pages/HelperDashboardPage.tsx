import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useQuery } from '@tanstack/react-query'
import { getMyHelperCompletion, getMyHelperProfile } from '../api/helper-api'
import { ProfileCompletion } from '../components/helpers/ProfileCompletion'
import { ReviewList } from '../components/reviews/ReviewList'
import { ReviewReplyForm } from '../components/reviews/ReviewReplyForm'

export function HelperDashboardPage() {
  const { user } = useAuth()
  const approvalStatus = user?.profile?.kind === 'HELPER' ? user.profile.approvalStatus : 'PENDING'
  const profile = useQuery({ queryKey: ['helper-me'], queryFn: getMyHelperProfile })
  const completion = useQuery({ queryKey: ['helper-completion'], queryFn: getMyHelperCompletion })

  return (
    <section className="dashboard-placeholder">
      <p className="eyebrow">Helper space</p>
      <h2>Welcome, {user?.firstName ?? 'helper'}</h2>
      <p>Availability, booking requests, and profile approval status will appear here.</p>
      <div className="status-pill">Profile approval: {approvalStatus}</div>
      {profile.data?.approvalStatus !== 'APPROVED' ? <p className="approval-notice">Your helper profile is pending administrator approval and is not visible publicly yet.</p> : null}
      {completion.isPending ? <p>Loading profile completion…</p> : null}
      {completion.isError ? <p role="alert" className="form-error">Unable to load profile completion.</p> : null}
      {completion.data ? <ProfileCompletion completion={completion.data} /> : null}
      <div className="dashboard-grid">
        <div className="placeholder-card">
          <h3>Booking requests</h3>
          <p>No new family requests yet.</p>
        </div>
        <div className="placeholder-card">
          <h3>Profile verification</h3>
          <p>Your verification checklist will appear here.</p>
        </div>
        <div className="placeholder-card"><h3>Availability</h3><p>Set and review your working windows here.</p></div>
        <div className="placeholder-card"><h3>Earnings</h3><p>Mock earnings summaries will appear here.</p></div>
      </div>
      <div className="dashboard-actions">
        <Link to="/helper/profile" className="button button--primary">Edit profile</Link>{' '}
        <Link to="/helper/profile/summary" className="button button--secondary">Profile summary</Link>{' '}
        <Link to="/helper/services" className="button button--secondary">Manage services</Link>{' '}
        <Link to="/helper/availability" className="button button--secondary">Set availability</Link>{' '}
        <Link to="/helper/verification" className="button button--secondary">Verification</Link>
      </div>
      <div className="dashboard-navigation">
        <Link to="/helper/booking-requests" className="button button--primary">Booking requests</Link>{' '}
        <Link to="/helper/schedule" className="button button--secondary">Upcoming schedule</Link>{' '}
        <Link to="/helper/booking-history" className="button button--secondary">Booking history</Link>{' '}
      </div>
      {profile.data ? <section className="helper-panel dashboard-reviews"><h3>Received reviews</h3><ReviewList helperProfileId={profile.data.id}>{(review) => review.helperReply ? null : <ReviewReplyForm reviewId={review.id} helperProfileId={profile.data.id} />}</ReviewList></section> : null}
      <Link to="/" className="button button--secondary">Return home</Link>
    </section>
  )
}
