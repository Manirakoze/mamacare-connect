import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useAuth } from '../features/auth/useAuth'
import { FilterPanel } from '../features/marketplace/FilterPanel'
import { HelperCard } from '../features/marketplace/HelperCard'
import { fetchServices, searchHelpers } from '../features/marketplace/marketplace.api'
import type { HelperFilters } from '../features/marketplace/marketplace.types'

const defaultFilters: HelperFilters = { page: 1 }

export function MarketplacePage() {
  const { accessToken } = useAuth()
  const [draftFilters, setDraftFilters] = useState(defaultFilters)
  const [filters, setFilters] = useState(defaultFilters)
  const servicesQuery = useQuery({ queryKey: ['marketplace-services'], queryFn: fetchServices })
  const helpersQuery = useQuery({
    queryKey: ['marketplace-helpers', filters],
    queryFn: () => searchHelpers(filters, accessToken ?? ''),
    enabled: Boolean(accessToken),
  })

  return (
    <section className="space-y-5">
      <div><h2 className="text-2xl font-bold text-slate-900">Find trusted family support</h2><p className="mt-1 text-sm text-slate-600">Browse only approved helpers and filter by what your family needs.</p></div>
      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        <FilterPanel values={draftFilters} services={servicesQuery.data ?? []} onChange={setDraftFilters} onApply={() => setFilters(draftFilters)} onReset={() => { setDraftFilters(defaultFilters); setFilters(defaultFilters) }} />
        <div>
          {helpersQuery.isPending ? <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">Loading approved helpers…</div> : null}
          {helpersQuery.isError ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{helpersQuery.error instanceof Error ? helpersQuery.error.message : 'Unable to load helpers.'}</div> : null}
          {helpersQuery.data?.items.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center"><h3 className="font-semibold text-slate-900">No helpers matched these filters</h3><p className="mt-1 text-sm text-slate-600">Try a wider city, rate, or availability search.</p></div> : null}
          {helpersQuery.data && helpersQuery.data.items.length > 0 ? <><div className="mb-3 text-sm text-slate-600">{helpersQuery.data.pagination.total} approved helpers</div><div className="grid gap-4 md:grid-cols-2">{helpersQuery.data.items.map((helper) => <HelperCard key={helper.id} helper={helper} />)}</div><div className="mt-5 flex items-center justify-center gap-3"><button type="button" disabled={filters.page <= 1} onClick={() => { const page = filters.page - 1; setDraftFilters({ ...filters, page }); setFilters({ ...filters, page }) }} className="rounded-md border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-600">Page {helpersQuery.data.pagination.page} of {helpersQuery.data.pagination.totalPages}</span><button type="button" disabled={filters.page >= helpersQuery.data.pagination.totalPages} onClick={() => { const page = filters.page + 1; setDraftFilters({ ...filters, page }); setFilters({ ...filters, page }) }} className="rounded-md border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next</button></div></> : null}
        </div>
      </div>
    </section>
  )
}
