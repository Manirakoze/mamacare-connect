import { useInfiniteQuery } from '@tanstack/react-query'
import { getMyDisputes } from '../../api/dispute-api'
import { DisputeCard } from '../../components/disputes/DisputeCard'
export function MyDisputesPage() {
  const query = useInfiniteQuery({ queryKey: ['disputes'], initialPageParam: undefined as string | undefined, queryFn: ({ pageParam }) => getMyDisputes(pageParam), getNextPageParam: (page) => page.nextCursor ?? undefined })
  if (query.isPending) return <p>Loading disputes…</p>
  if (query.isError) return <p className="form-error" role="alert">Unable to load disputes.</p>
  const disputes = query.data.pages.flatMap((page) => page.disputes)
  return <section className="trust-page"><p className="eyebrow">Booking concerns</p><h2>My disputes</h2><div className="trust-list">{disputes.length ? disputes.map((dispute) => <DisputeCard key={dispute.id} dispute={dispute} to={`/disputes/${dispute.id}`} />) : <div className="empty-state"><h3>No disputes</h3><p>Your booking disputes will appear here.</p></div>}</div>{query.hasNextPage ? <button className="button button--secondary" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>{query.isFetchingNextPage ? 'Loading…' : 'Load more disputes'}</button> : null}</section>
}
