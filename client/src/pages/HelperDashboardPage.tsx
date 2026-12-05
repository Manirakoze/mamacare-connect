import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function HelperDashboardPage() {
  const { user } = useAuth()
  const approvalStatus = user?.profile?.kind === 'HELPER' ? user.profile.approvalStatus : 'PENDING'
  return (
    <section className="dashboard-placeholder">
      <p className="eyebrow">Helper space</p>
      <h2>Welcome, {user?.firstName ?? 'helper'}</h2>
      <p>Availability, booking requests, and profile approval status will appear here.</p>
      <div className="status-pill">Profile approval: {approvalStatus}</div>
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
      <Link to="/" className="button button--secondary">Return home</Link>
    </section>
  )
}
