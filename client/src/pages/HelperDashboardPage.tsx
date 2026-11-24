import { Link } from 'react-router-dom'

export function HelperDashboardPage() {
  return (
    <section className="dashboard-placeholder">
      <p className="eyebrow">Helper space</p>
      <h2>Your experience, ready to make a difference</h2>
      <p>Availability, booking requests, and profile approval status will appear here.</p>
      <div className="dashboard-grid">
        <div className="placeholder-card">
          <h3>Booking requests</h3>
          <p>No new family requests yet.</p>
        </div>
        <div className="placeholder-card">
          <h3>Profile verification</h3>
          <p>Your verification checklist will appear here.</p>
        </div>
      </div>
      <Link to="/" className="button button--secondary">Return home</Link>
    </section>
  )
}
