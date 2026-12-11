import { useInfiniteQuery } from '@tanstack/react-query'
import { getHelperReviews } from '../../api/review-api'
import type { Review } from '../../types/review'
import { ReviewCard } from './ReviewCard'
import { RatingSummary } from './RatingSummary'

export function ReviewList({ helperProfileId, children }: {
  helperProfileId: string
  children?: (review: Review) => React.ReactNode
}) {
  const query = useInfiniteQuery({
    queryKey: ['helper-reviews', helperProfileId],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => getHelperReviews(helperProfileId, pageParam),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: Boolean(helperProfileId),
  })
  const reviews = query.data?.pages.flatMap((page) => page.reviews) ?? []
  const summary = query.data?.pages[0]?.reviewSummary
  return <section className="review-section" aria-live="polite">
    {summary ? <RatingSummary summary={summary} /> : null}
    {query.isPending ? <p role="status">Loading reviews…</p> : null}
    {query.isError ? <p className="form-error" role="alert">Unable to load reviews.</p> : null}
    {!query.isPending && reviews.length === 0 ? <div className="empty-state"><h3>No visible reviews yet</h3><p>Completed family reviews will appear here after submission.</p></div> : null}
    <div className="trust-list">{reviews.map((review) => <ReviewCard key={review.id} review={review}>{children?.(review)}</ReviewCard>)}</div>
    {query.hasNextPage ? <button className="button button--secondary" type="button" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>{query.isFetchingNextPage ? 'Loading…' : 'Load more reviews'}</button> : null}
  </section>
}
