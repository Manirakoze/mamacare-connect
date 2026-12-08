import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../features/auth/useAuth'
import { fetchHelper } from '../features/marketplace/marketplace.api'
import { BookingForm } from '../features/bookings/BookingForm'

export function HelperDetailsPage() {
  const { helperId = '' } = useParams()
  const { user } = useAuth()
  const helperQuery = useQuery({ queryKey: ['helper', helperId], queryFn: () => fetchHelper(helperId), enabled: Boolean(helperId) })

  if (helperQuery.isPending) return <p className="p-8 text-center text-sm text-slate-600">Loading helper profile…</p>
  if (helperQuery.isError) return <div role="alert" className="rounded-lg bg-red-50 p-5 text-sm text-red-700">{helperQuery.error instanceof Error ? helperQuery.error.message : 'Unable to load this helper.'}</div>
  const helper = helperQuery.data
  const bookingForm = user?.role === 'FAMILY' ? <BookingForm helper={helper} /> : null

  return (
    <article className="space-y-6">
      <Link to="/marketplace" className="text-sm font-semibold text-rose-700 underline">
        ← Back to helpers
      </Link>
      <header className="flex flex-col gap-5 rounded-xl bg-rose-50 p-5 sm:flex-row sm:items-center">
        {helper.profilePhotoUrl ? (
          <img
            src={helper.profilePhotoUrl}
            alt={helper.firstName}
            className="h-28 w-28 rounded-full object-cover"
          />
        ) : (
          <div className="grid h-28 w-28 place-items-center rounded-full bg-rose-200 text-2xl font-bold text-rose-800">
            {helper.firstName[0]}
          </div>
        )}
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{helper.firstName}</h2>
          <p className="text-sm text-slate-700">
            {helper.city} · {helper.yearsExperience} years of experience
          </p>
          <p className="mt-2 font-semibold text-rose-700">
            ★ {helper.averageRating.toFixed(1)} average rating
          </p>
        </div>
      </header>
      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-5">
          <div>
            <h3 className="font-bold text-slate-900">About</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{helper.biography}</p>
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Services</h3>
            <ul className="mt-2 space-y-2">
              {helper.services.map(({ service, hourlyRate }) => (
                <li key={service.slug} className="flex justify-between gap-4 rounded-md bg-slate-50 px-3 py-2 text-sm">
                  <span>{service.name}</span>
                  <span className="font-semibold">${hourlyRate.toFixed(2)}/hr</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Verification</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {helper.verificationBadges.map((badge) => (
                <li key={badge} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                  {badge.replaceAll('_', ' ')}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <aside className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-lg font-bold">
            ${helper.hourlyRate?.toFixed(2) ?? '—'}{' '}
            <span className="text-sm font-normal text-slate-500">general hourly rate</span>
          </div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt>Service radius</dt>
              <dd>Discussed before booking</dd>
            </div>
            <div className="flex justify-between">
              <dt>Transportation</dt>
              <dd>{helper.hasTransportation ? 'Available' : 'Not available'}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Languages</dt>
              <dd className="text-right">{helper.languages.join(', ')}</dd>
            </div>
            <div>
              <dt>Postal-code area</dt>
              <dd className="mt-1 text-slate-600">Shared after a booking is accepted</dd>
            </div>
            <div>
              <dt>Verification</dt>
              <dd>{helper.verificationBadges.length} approved checks</dd>
            </div>
          </dl>
        </aside>
      </section>
      {bookingForm}
    </article>
  )
}
