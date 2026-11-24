import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-xl space-y-3 text-center">
      <h2 className="text-3xl font-bold text-slate-900">Page Not Found</h2>
      <p className="text-sm text-slate-700">The page you are looking for does not exist or has moved.</p>
      <Link
        to="/"
        className="inline-flex rounded-md bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
      >
        Return Home
      </Link>
    </section>
  )
}
