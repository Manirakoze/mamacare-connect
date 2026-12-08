import type { HelperFilters as Filters } from '../../types/marketplace'

interface Props { values: Filters; onChange(values: Filters): void }
const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']

export function HelperFilters({ values, onChange }: Props) {
  const update = <K extends keyof Filters>(key: K, value: Filters[K]) => onChange({ ...values, [key]: value, page: 1 })
  return (
    <aside className="filter-panel" aria-label="Helper marketplace filters">
      <h3>Filter helpers</h3>
      <label>City<input autoComplete="address-level2" value={values.city ?? ''} onChange={(event) => update('city', event.target.value || undefined)} /></label>
      <label>Service slug<input value={values.service ?? ''} onChange={(event) => update('service', event.target.value || undefined)} placeholder="meal-preparation" /></label>
      <label>Language<input value={values.language ?? ''} onChange={(event) => update('language', event.target.value || undefined)} /></label>
      <label>Transportation<select value={values.hasTransportation ?? ''} onChange={(event) => update('hasTransportation', event.target.value ? event.target.value as 'true' | 'false' : undefined)}><option value="">Any</option><option value="true">Available</option><option value="false">Unavailable</option></select></label>
      <div className="filter-range"><label>Minimum hourly rate<input type="number" min="0" value={values.minRate ?? ''} onChange={(event) => update('minRate', event.target.value ? Number(event.target.value) : undefined)} /></label><label>Maximum hourly rate<input type="number" min="0" value={values.maxRate ?? ''} onChange={(event) => update('maxRate', event.target.value ? Number(event.target.value) : undefined)} /></label></div>
      <label>Day of availability<select value={values.dayOfWeek ?? ''} onChange={(event) => update('dayOfWeek', event.target.value || undefined)}><option value="">Any day</option>{days.map((day) => <option key={day} value={day}>{day}</option>)}</select></label>
      <label>Sort order<select value={values.sort ?? 'rating-desc'} onChange={(event) => update('sort', event.target.value as Filters['sort'])}><option value="rating-desc">Highest rating</option><option value="rate-asc">Lowest rate</option><option value="rate-desc">Highest rate</option><option value="experience-desc">Most experience</option><option value="newest">Newest</option></select></label>
      <button type="button" className="button button--secondary" onClick={() => onChange({ page: 1, pageSize: 12 })}>Clear filters</button>
    </aside>
  )
}
