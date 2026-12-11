import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { getAdminReviews, hideReview, restoreReview } from '../../api/review-api'
import { ReviewCard } from '../../components/reviews/ReviewCard'

export function AdminReviewsPage() {
  const client = useQueryClient()
  const [reason, setReason] = useState('')
  const query = useInfiniteQuery({
    queryKey: ['admin-reviews'],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => getAdminReviews(pageParam),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  })
  const hide = useMutation({ mutationFn: ({ id, reason: value }: { id: string; reason: string }) => hideReview(id, value), onSuccess: () => { setReason(''); void client.invalidateQueries({ queryKey: ['admin-reviews'] }); void client.invalidateQueries({ queryKey: ['helper-reviews'] }) } })
  const restore = useMutation({ mutationFn: ({ id, reason: value }: { id: string; reason?: string }) => restoreReview(id, value), onSuccess: () => { setReason(''); void client.invalidateQueries({ queryKey: ['admin-reviews'] }); void client.invalidateQueries({ queryKey: ['helper-reviews'] }) } })
  const reviews = query.data?.pages.flatMap((page) => page.reviews) ?? []
  return <section className="trust-page"><p className="eyebrow">Trust administration</p><h2>Review moderation</h2><p>Hiding a review excludes it from public averages and review pages while preserving the audit record.</p><label className="form-field">Moderation reason<textarea rows={3} minLength={10} maxLength={1_000} value={reason} onChange={(event) => setReason(event.target.value)} /></label>{query.isPending ? <p role="status">Loading reviews…</p> : null}{query.isError ? <p className="form-error" role="alert">Unable to load reviews.</p> : null}<div className="trust-list">{reviews.map((review) => <div key={review.id} className="trust-card moderation-review"><ReviewCard review={review} /><div className="button-row"><span className={`status-pill ${review.hiddenAt ? 'danger' : ''}`}>{review.hiddenAt ? 'Hidden' : 'Visible'}</span>{review.hiddenAt ? <button className="button button--secondary" disabled={restore.isPending} onClick={() => restore.mutate({ id: review.id, ...(reason.trim().length >= 10 ? { reason: reason.trim() } : {}) })}>Restore review</button> : <button className="button button--secondary danger" disabled={hide.isPending || reason.trim().length < 10} onClick={() => { if (window.confirm('Hide this review from public pages and rating calculations?')) hide.mutate({ id: review.id, reason: reason.trim() }) }}>Hide review</button>}</div>{review.hiddenReason ? <p className="form-note">Reason: {review.hiddenReason}</p> : null}</div>)}</div>{query.hasNextPage ? <button className="button button--secondary" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>Load more reviews</button> : null}{hide.isError || restore.isError ? <p className="form-error" role="alert">The moderation action failed. Verify the reason and try again.</p> : null}</section>
}
