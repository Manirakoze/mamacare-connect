import { useInfiniteQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { getAdminDisputes } from '../../api/dispute-api'
import { DisputeCard } from '../../components/disputes/DisputeCard'
import type { DisputeStatus } from '../../types/dispute'
export function AdminDisputesPage() {
  const [filters, setFilters] = useState<{ status?: DisputeStatus; from?: string; to?: string }>({
    status: undefined,
    from: undefined,
    to: undefined,
  })
  const query = useInfiniteQuery({
    queryKey: ['admin-disputes', filters],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => getAdminDisputes({ ...filters, ...(pageParam ? { cursor: pageParam } : {}) }),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  })
  const disputes = query.data?.pages.flatMap((page) => page.disputes) ?? []
  return (
    <section className="trust-page">
      <p className="eyebrow">Dispute administration</p>
      <h2>Booking disputes</h2>
      <div className="dispute-filters">
        <label>
          Status
          <select
            value={filters.status ?? ''}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                status: event.target.value as DisputeStatus || undefined,
              }))
            }
          >
            <option value="">All statuses</option>
            {['OPEN', 'UNDER_REVIEW', 'AWAITING_FAMILY', 'AWAITING_HELPER', 'RESOLVED', 'CLOSED'].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          From date
          <input
            type="date"
            value={filters.from ?? ''}
            onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value || undefined }))}
          />
        </label>
        <label>
          To date
          <input
            type="date"
            value={filters.to ?? ''}
            onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value || undefined }))}
          />
        </label>
      </div>
      {query.isPending ? <p role="status">Loading disputes…</p> : null}
      {query.isError ? <p className="form-error" role="alert">Unable to load disputes.</p> : null}
      <div className="trust-list">
        {disputes.map((dispute) => (
          <DisputeCard key={dispute.id} dispute={dispute} to={`/admin/disputes/${dispute.id}`} />
        ))}
        {!query.isPending && disputes.length === 0 ? <p className="empty-state">No disputes match these filters.</p> : null}
      </div>
      {query.hasNextPage ? (
        <button
          className="button button--secondary"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? 'Loading…' : 'Load more disputes'}
        </button>
      ) : null}
    </section>
  )
}
