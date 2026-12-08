import type { DayOfWeek, HelperFilters, MarketplaceService } from './marketplace.types'

const days: Array<{ value: DayOfWeek; label: string }> = [
  { value: 'MONDAY', label: 'Monday' },
  { value: 'TUESDAY', label: 'Tuesday' },
  { value: 'WEDNESDAY', label: 'Wednesday' },
  { value: 'THURSDAY', label: 'Thursday' },
  { value: 'FRIDAY', label: 'Friday' },
  { value: 'SATURDAY', label: 'Saturday' },
  { value: 'SUNDAY', label: 'Sunday' },
]

interface FilterPanelProps {
  values: HelperFilters
  services: MarketplaceService[]
  onChange(values: HelperFilters): void
  onApply(): void
  onReset(): void
}

export function FilterPanel({ values, services, onChange, onApply, onReset }: FilterPanelProps) {
  const update = <K extends keyof HelperFilters>(key: K, value: HelperFilters[K]) => onChange({ ...values, [key]: value, page: 1 })
  return (
    <aside className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm" aria-label="Marketplace filters">
      <div><h2 className="font-bold text-slate-900">Find the right helper</h2><p className="text-xs text-slate-500">Search approved non-medical support.</p></div>
      <label className="block text-sm font-medium">City<input value={values.city ?? ''} onChange={(event) => update('city', event.target.value || undefined)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" placeholder="City" /></label>
      <label className="block text-sm font-medium">Service<select value={values.service ?? ''} onChange={(event) => update('service', event.target.value || undefined)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"><option value="">All services</option>{services.map((service) => <option key={service.slug} value={service.slug}>{service.name}</option>)}</select></label>
      <label className="block text-sm font-medium">Availability<select value={values.dayOfWeek ?? ''} onChange={(event) => update('dayOfWeek', event.target.value === '' ? undefined : event.target.value as DayOfWeek)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"><option value="">Any day</option>{days.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}</select></label>
      <label className="block text-sm font-medium">Language<input value={values.language ?? ''} onChange={(event) => update('language', event.target.value || undefined)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" placeholder="e.g. Spanish" /></label>
      <div className="grid grid-cols-2 gap-2"><label className="text-sm font-medium">Min $<input type="number" min="0" value={values.minRate ?? ''} onChange={(event) => update('minRate', event.target.value ? Number(event.target.value) : undefined)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" /></label><label className="text-sm font-medium">Max $<input type="number" min="0" value={values.maxRate ?? ''} onChange={(event) => update('maxRate', event.target.value ? Number(event.target.value) : undefined)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" /></label></div>
      <label className="block text-sm font-medium">Transportation<select value={values.hasTransportation ?? ''} onChange={(event) => update('hasTransportation', event.target.value ? event.target.value as 'true' | 'false' : undefined)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"><option value="">Any</option><option value="true">Available</option><option value="false">Unavailable</option></select></label>
      <label className="block text-sm font-medium">Minimum rating<select value={values.minRating ?? ''} onChange={(event) => update('minRating', event.target.value ? Number(event.target.value) : undefined)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"><option value="">Any rating</option><option value="3">3+ stars</option><option value="4">4+ stars</option><option value="4.5">4.5+ stars</option></select></label>
      <label className="block text-sm font-medium">Sort by<select value={values.sort ?? 'rating-desc'} onChange={(event) => update('sort', event.target.value as NonNullable<HelperFilters['sort']>)} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"><option value="rating-desc">Highest rating</option><option value="rate-asc">Lowest rate</option><option value="rate-desc">Highest rate</option><option value="experience-desc">Most experience</option><option value="newest-profiles">Newest profiles</option></select></label>
      <div className="flex gap-2"><button type="button" onClick={onApply} className="flex-1 rounded-md bg-rose-600 px-3 py-2 text-sm font-semibold text-white">Apply filters</button><button type="button" onClick={onReset} className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold">Reset</button></div>
    </aside>
  )
}
