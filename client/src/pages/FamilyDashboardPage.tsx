import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function FamilyDashboardPage() {
  const { user } = useAuth()
   return (
    <section className="dashboard-placeholder">
      <p className="eyebrow">Family space</p><h2>Welcome, {user?.firstName ?? 'family'}</h2><p>Your support requests, helper matches, and upcoming visits are organized here.</p>
      <div className="dashboard-actions"><Link to="/marketplace" className="button button--primary">Find a helper</Link></div>
      <div className="dashboard-grid"><div className="placeholder-card"><h3>Upcoming bookings</h3><p>No visits scheduled yet.</p></div><div className="placeholder-card"><h3>Recent activity</h3><p>Your booking and helper activity will appear here.</p></div></div>
     </section>
   )
}
