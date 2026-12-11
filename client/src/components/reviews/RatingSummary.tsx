import type { ReviewSummary } from '../../types/review'
export function RatingSummary({ summary }: { summary: ReviewSummary }) {
  return <aside className="rating-summary"><strong>{summary.averageRating.toFixed(2)}</strong><span>★ average</span><p>{summary.totalVisibleReviews} visible review{summary.totalVisibleReviews === 1 ? '' : 's'}</p><div>{[5,4,3,2,1].map((rating) => <span key={rating}>{rating} ★ <progress value={summary.ratingDistribution[rating as 1 | 2 | 3 | 4 | 5]} max={Math.max(1, summary.totalVisibleReviews)} /></span>)}</div></aside>
}
