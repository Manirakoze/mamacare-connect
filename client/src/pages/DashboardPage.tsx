import { Link } from 'react-router-dom'
import { useAuth } from '../features/auth/useAuth'

export function DashboardPage() {
  const { user } = useAuth()

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Welcome to your dashboard</h2>
        <p className="mt-1 text-sm text-slate-700">Signed in as {user?.email}</p>
      </div>
      <div className="rounded-lg border border-rose-100 bg-rose-50 p-4">
        <p className="text-sm font-semibold text-slate-900">Account role: {user?.role}</p>
        <p className="mt-1 text-sm text-slate-700">
          Role-specific features will be added in upcoming phases.
        </p>
      </div>
      <Link to="/" className="text-sm font-semibold text-rose-700 underline">
        Return home
      </Link>
    </section>
  )
}
