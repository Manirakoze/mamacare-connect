import { Link } from 'react-router-dom'

export function FamilyDashboardPage() {
   return (
    <section className="dashboard-placeholder">
      <p className="eyebrow">Family space</p><h2>Your support, organized in one place</h2><p>Booking requests, helper matches, and upcoming support visits will appear here.</p>
      <div className="dashboard-grid"><div className="placeholder-card"><h3>Upcoming support</h3><p>No visits scheduled yet.</p></div><div className="placeholder-card"><h3>Saved helpers</h3><p>Your verified helper shortlist will appear here.</p></div></div>
      <Link to="/" className="button button--secondary">Explore MamaCare Connect</Link>
     </section>
   )
}
