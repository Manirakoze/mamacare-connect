import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="not-found">
      <p className="eyebrow">Error 404</p><h2>We could not find that page</h2>
      <p>The page may have moved, or the address may be incorrect.</p>
      <Link
        to="/"
        className="button button--primary"
      >
        Return Home
      </Link>
    </section>
  )
}
