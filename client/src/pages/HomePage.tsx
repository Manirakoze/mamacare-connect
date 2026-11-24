import { useQuery } from '@tanstack/react-query'
import { fetchHealth } from '../api/health'

export function HomePage() {
  const healthQuery = useQuery({
    queryKey: ['health-check'],
    queryFn: fetchHealth,
    retry: 1,
  })

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Welcome to MamaCare Connect</h2>
        <p className="max-w-3xl text-sm text-slate-700 sm:text-base">
          We connect families with verified older women who provide trusted non-medical household and
          companionship support.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          'Light housekeeping',
          'Meal preparation',
          'Child supervision',
          'Appointment accompaniment',
        ].map((service) => (
          <article key={service} className="rounded-lg border border-rose-100 bg-rose-50/70 p-4">
            <h3 className="text-sm font-semibold text-slate-900">{service}</h3>
            <p className="mt-1 text-xs text-slate-600">Included in MVP service directory.</p>
          </article>
        ))}
      </div>

      <section className="rounded-lg border border-slate-200 bg-slate-50 p-4">
        <h3 className="text-lg font-semibold text-slate-900">API Health</h3>
        {healthQuery.isPending ? <p className="mt-2 text-sm text-slate-600">Checking server status...</p> : null}
        {healthQuery.isError ? (
          <p role="alert" className="mt-2 text-sm font-medium text-red-700">
            {healthQuery.error instanceof Error
              ? healthQuery.error.message
              : 'Unable to reach API health endpoint.'}
          </p>
        ) : null}
        {healthQuery.data ? (
          <p className="mt-2 text-sm text-emerald-700">
            {healthQuery.data.service} is {healthQuery.data.status} at {new Date(healthQuery.data.timestamp).toLocaleString()}.
          </p>
        ) : null}
      </section>
    </section>
  )
}
