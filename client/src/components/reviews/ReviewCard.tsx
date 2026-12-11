import type { Review } from '../../types/review'
export function ReviewCard({ review, children }: { review: Review; children?: React.ReactNode }) {
  return <article className="trust-card"><div className="button-row"><strong>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</strong><time>{new Date(review.createdAt).toLocaleDateString()}</time></div>{review.comment ? <p>{review.comment}</p> : <p className="muted">No written comment.</p>}{review.helperReply ? <blockquote><strong>Helper response</strong><p>{review.helperReply}</p></blockquote> : null}{children}</article>
}
