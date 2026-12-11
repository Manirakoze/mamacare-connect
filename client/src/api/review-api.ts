import { apiRequest } from './api-client'
import type { Review, ReviewPage } from '../types/review'
import type { ReviewInput } from '../schemas/review-schema'

export function getHelperReviews(helperId: string, cursor?: string): Promise<ReviewPage> {
  const params = new URLSearchParams({ limit: '10' })
  if (cursor) params.set('cursor', cursor)
  return apiRequest(`/helpers/${encodeURIComponent(helperId)}/reviews?${params.toString()}`)
}
export async function createReview(bookingId: string, input: ReviewInput): Promise<Review> {
  return (await apiRequest<{ review: Review }>(`/bookings/${encodeURIComponent(bookingId)}/review`, {
    method: 'POST', body: JSON.stringify(input),
  })).review
}
export async function updateReview(id: string, input: Partial<ReviewInput>): Promise<Review> {
  return (await apiRequest<{ review: Review }>(`/reviews/${encodeURIComponent(id)}`, {
    method: 'PATCH', body: JSON.stringify(input),
  })).review
}
export async function replyToReview(id: string, reply: string): Promise<Review> {
  return (await apiRequest<{ review: Review }>(`/reviews/${encodeURIComponent(id)}/reply`, {
    method: 'POST', body: JSON.stringify({ reply }),
  })).review
}
export async function deleteReview(id: string): Promise<void> {
  await apiRequest(`/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
export async function hideReview(id: string, reason: string): Promise<void> {
  await apiRequest(`/admin/reviews/${encodeURIComponent(id)}/hide`, { method: 'PATCH', body: JSON.stringify({ reason }) })
}
export async function restoreReview(id: string, reason?: string): Promise<void> {
  await apiRequest(`/admin/reviews/${encodeURIComponent(id)}/restore`, { method: 'PATCH', body: JSON.stringify(reason ? { reason } : {}) })
}
export type AdminReview = Review & { helperId: string; familyId: string; hiddenAt: string | null; hiddenReason: string | null }
export type AdminReviewPage = { reviews: AdminReview[]; nextCursor: string | null }
export function getAdminReviews(cursor?: string): Promise<AdminReviewPage> {
  const params = new URLSearchParams({ limit: '20' })
  if (cursor) params.set('cursor', cursor)
  return apiRequest(`/admin/reviews?${params.toString()}`)
}
