import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import { hideReviewSchema, restoreReviewSchema } from './review.moderation.schemas.js'
import { hideReview, listAdminReviews, restoreReview } from './review.moderation.service.js'
import { z } from 'zod'

function requireAdminId(request: Request): string {
  if (!request.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }
  return request.auth.userId
}

function reviewId(request: Request): string {
  const value = request.params.reviewId
  if (typeof value !== 'string' || !value) {
    throw new AppError('Review ID is required.', 400, 'INVALID_REVIEW_ID')
  }
  return value
}

const adminReviewListSchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict()

export async function hide(request: Request, response: Response): Promise<void> {
  const adminId = requireAdminId(request)
  const { reason } = hideReviewSchema.parse(request.body)
  await hideReview(reviewId(request), adminId, reason)
  response.status(200).json({ success: true })
}

export async function restore(request: Request, response: Response): Promise<void> {
  const adminId = requireAdminId(request)
  const { reason } = restoreReviewSchema.parse(request.body)
  await restoreReview(reviewId(request), adminId, reason)
  response.status(200).json({ success: true })
}

export async function list(request: Request, response: Response): Promise<void> {
  const input = adminReviewListSchema.parse(request.query)
  response.status(200).json(await listAdminReviews(input.cursor, input.limit))
}
