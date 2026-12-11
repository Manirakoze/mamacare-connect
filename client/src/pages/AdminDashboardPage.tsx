import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function AdminDashboardPage() {
  const { user } = useAuth()
  return (
    <section className="dashboard-placeholder">
      <p className="eyebrow">Administrator space</p>
      <h2>Welcome, {user?.firstName ?? 'administrator'}</h2>
      <div className="dashboard-grid">
        <div className="placeholder-card"><h3>Helper approvals</h3><p>Pending marketplace profiles will appear here.</p></div>
        <div className="placeholder-card"><h3>Active users</h3><p>Active family and helper accounts will appear here.</p></div>
        <div className="placeholder-card"><h3>Bookings</h3><p>Booking activity and lifecycle monitoring will appear here.</p></div>
        <div className="placeholder-card"><h3>Safety reports</h3><p>Reviewed safety and verification reports will appear here.</p></div>
      </div>
      <div className="dashboard-actions">
        <Link to="/admin/helpers" className="button button--primary">Review helper profiles</Link>
        <Link to="/admin/reviews" className="button button--secondary">Moderate reviews</Link>
      </div>
      <Link to="/" className="button button--secondary">Return home</Link>
    </section>
  )
}
