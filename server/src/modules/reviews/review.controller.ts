import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import { createReviewSchema } from './review.schemas.js'
import {
  reviewListSchema,
  reviewReplySchema,
  updateReviewSchema,
} from './review.endpoint.schemas.js'
import {
  createBookingReview,
  listHelperReviews,
  deleteReview,
  replyToReview,
  updateReview,
} from './review.secure-workflows.js'

function requireAuth(request: Request): NonNullable<Request['auth']> {
  if (!request.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }
  return request.auth
}

function requiredParam(request: Request, name: string, code: string): string {
  const value = request.params[name]
  if (typeof value !== 'string' || !value) {
    throw new AppError(`${name} is required.`, 400, code)
  }
  return value
}

export async function create(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  const bookingId = requiredParam(request, 'bookingId', 'INVALID_BOOKING_ID')
  response.status(201).json({
    review: await createBookingReview(bookingId, auth.userId, createReviewSchema.parse(request.body)),
  })
}

export async function list(request: Request, response: Response): Promise<void> {
  const helperId = requiredParam(request, 'helperId', 'INVALID_HELPER_ID')
  const input = reviewListSchema.parse(request.query)
  response.status(200).json(await listHelperReviews(helperId, input))
}

export async function update(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  const reviewId = requiredParam(request, 'reviewId', 'INVALID_REVIEW_ID')
  response.status(200).json({
    review: await updateReview(reviewId, auth.userId, updateReviewSchema.parse(request.body)),
  })
}

export async function reply(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  const reviewId = requiredParam(request, 'reviewId', 'INVALID_REVIEW_ID')
  response.status(200).json({
    review: await replyToReview(reviewId, auth.userId, reviewReplySchema.parse(request.body)),
  })
}

export async function remove(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  const reviewId = requiredParam(request, 'reviewId', 'INVALID_REVIEW_ID')
  await deleteReview(reviewId, auth.userId)
  response.status(204).send()
}
