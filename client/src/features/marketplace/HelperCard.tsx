import { Link } from 'react-router-dom'
import type { HelperProfile } from './marketplace.types'

export function HelperCard({ helper }: { helper: HelperProfile }) {
  const initials = `${helper.firstName[0] ?? ''}${helper.lastName[0] ?? ''}`.toUpperCase()
  return (
    <article className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        {helper.profilePhotoUrl ? <img src={helper.profilePhotoUrl} alt={`${helper.firstName} ${helper.lastName}`} className="h-16 w-16 rounded-full object-cover" /> : <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-rose-100 font-bold text-rose-800">{initials}</div>}
        <div className="min-w-0">
          <h3 className="truncate font-bold text-slate-900">{helper.firstName} {helper.lastName}</h3>
          <p className="text-sm text-slate-600">{helper.city ?? 'Local helper'} · {helper.yearsExperience} years</p>
          <p className="mt-1 text-sm font-semibold text-rose-700">★ {helper.averageRating.toFixed(1)} <span className="font-normal text-slate-500">({helper.ratingCount})</span></p>
        </div>
      </div>
      <p className="mt-4 line-clamp-3 flex-1 text-sm text-slate-700">{helper.biography}</p>
      <div className="mt-4 flex flex-wrap gap-2">{helper.services.slice(0, 3).map(({ service }) => <span key={service.slug} className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-800">{service.name}</span>)}</div>
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div><span className="text-lg font-bold text-slate-900">${helper.hourlyRate?.toFixed(2) ?? '—'}</span><span className="text-xs text-slate-500"> / hour</span></div>
        <Link to={`/marketplace/helpers/${helper.id}`} className="rounded-md bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-700">View profile</Link>
      </div>
    </article>
  )
}
