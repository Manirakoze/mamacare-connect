import { Link } from 'react-router-dom'

export function UnauthorizedPage() {
  return (
    <section className="not-found">
      <p className="eyebrow">Access denied</p>
      <h2>You do not have permission to view this page</h2>
      <p>Use your assigned dashboard or return to the home page.</p>
      <Link to="/" className="button button--primary">Return home</Link>
    </section>
  )
}
