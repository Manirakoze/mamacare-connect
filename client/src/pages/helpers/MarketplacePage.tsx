import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { searchHelpers } from '../../api/marketplace-api'
import { HelperCard } from '../../components/helpers/HelperCard'
import { HelperFilters } from '../../components/helpers/HelperFilters'
import type { HelperFilters as Filters } from '../../types/marketplace'

function filtersFromParams(params: URLSearchParams): Filters {
  const number = (key: string) => {
    const value = params.get(key)
    return value !== null && value !== '' ? Number(value) : undefined
  }
  const transportation = params.get('hasTransportation')
  return {
    page: Math.max(1, number('page') ?? 1),
    pageSize: 12,
    ...(params.get('city') ? { city: params.get('city')! } : {}),
    ...(params.get('service') ? { service: params.get('service')! } : {}),
    ...(params.get('language') ? { language: params.get('language')! } : {}),
    ...(number('minRate') !== undefined ? { minRate: number('minRate')! } : {}),
    ...(number('maxRate') !== undefined ? { maxRate: number('maxRate')! } : {}),
    ...(transportation === 'true' || transportation === 'false' ? { hasTransportation: transportation } : {}),
    ...(params.get('dayOfWeek') ? { dayOfWeek: params.get('dayOfWeek')! } : {}),
    ...(params.get('sort') ? { sort: params.get('sort') as Filters['sort'] } : {}),
  }
}

function paramsFromFilters(filters: Filters): URLSearchParams {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries({ ...filters, pageSize: undefined })) {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }
  return params
}

export function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => filtersFromParams(searchParams), [searchParams])
  const query = useQuery({
    queryKey: ['helpers', filters],
    queryFn: () => searchHelpers(filters),
    placeholderData: keepPreviousData,
  })
  const updateFilters = (next: Filters) => setSearchParams(paramsFromFilters({ ...next, pageSize: 12 }))

  return (
    <section className="helper-marketplace">
      <header>
        <p className="eyebrow">Marketplace</p>
        <h2>Find verified family support</h2>
        <p>Browse approved non-medical household and childcare helpers.</p>
      </header>
      <div className="marketplace-layout">
        <HelperFilters values={filters} onChange={updateFilters} />
        <div aria-busy={query.isFetching}>
          {query.isError ? (
            <div className="empty-state" role="alert">
              <h3>We could not load helpers</h3>
              <p>{query.error instanceof Error ? query.error.message : 'Please try again.'}</p>
              <button className="button button--primary" onClick={() => void query.refetch()}>
                Retry
              </button>
            </div>
          ) : null}
          {query.isPending ? (
            <div className="helper-grid" aria-label="Loading helpers">
              {Array.from({ length: 6 }, (_, index) => (
                <div className="helper-card helper-card--skeleton" key={index}>
                  <span />
                  <span />
                  <span />
                </div>
              ))}
            </div>
          ) : null}
          {query.data?.data.length === 0 ? (
            <div className="empty-state">
              <h3>No helpers matched these filters</h3>
              <p>Try broadening the city, rate, language, service, or availability filters.</p>
            </div>
          ) : null}
          {query.data && query.data.data.length > 0 ? (
            <>
              <p className="results-count" role="status">
                {query.data.pagination.totalItems} approved helpers
                {query.isFetching ? ' · Updating…' : ''}
              </p>
              <div className="helper-grid">{query.data.data.map((helper) => <HelperCard key={helper.id} helper={helper} />)}</div>
              <nav className="pagination" aria-label="Marketplace pages">
                <button
                  type="button"
                  className="button button--secondary"
                  disabled={filters.page <= 1 || query.isFetching}
                  onClick={() => updateFilters({ ...filters, page: filters.page - 1 })}
                >
                  Previous
                </button>
                <span>
                  Page {query.data.pagination.page} of {query.data.pagination.totalPages}
                </span>
                <button
                  type="button"
                  className="button button--secondary"
                  disabled={filters.page >= query.data.pagination.totalPages || query.isFetching}
                  onClick={() => updateFilters({ ...filters, page: filters.page + 1 })}
                >
                  Next
                </button>
              </nav>
            </>
          ) : null}
        </div>
      </div>
    </section>
  )
}
