import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import { reviewListSchema, reviewReplySchema, updateReviewSchema } from './review.endpoint.schemas.js'
import { createReviewSchema } from './review.schemas.js'
import {
  createBookingReview,
  deleteReview,
  listHelperReviews,
  replyToReview,
  updateReview,
} from './review.secure-workflows.js'

function requireAuth(request: Request): NonNullable<Request['auth']> {
  if (!request.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  return request.auth
}

function parameter(request: Request, name: string, code: string): string {
  const value = request.params[name]
  if (typeof value !== 'string' || !value) throw new AppError(`${name} is required.`, 400, code)
  return value
}

export async function create(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  response.status(201).json({
    review: await createBookingReview(
      parameter(request, 'bookingId', 'INVALID_BOOKING_ID'),
      auth.userId,
      createReviewSchema.parse(request.body),
    ),
  })
}

export async function list(request: Request, response: Response): Promise<void> {
  response.status(200).json(await listHelperReviews(
    parameter(request, 'helperId', 'INVALID_HELPER_ID'),
    reviewListSchema.parse(request.query),
  ))
}

export async function update(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  response.status(200).json({ review: await updateReview(
    parameter(request, 'reviewId', 'INVALID_REVIEW_ID'),
    auth.userId,
    updateReviewSchema.parse(request.body),
  ) })
}

export async function reply(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  response.status(200).json({ review: await replyToReview(
    parameter(request, 'reviewId', 'INVALID_REVIEW_ID'),
    auth.userId,
    reviewReplySchema.parse(request.body),
  ) })
}

export async function remove(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  await deleteReview(parameter(request, 'reviewId', 'INVALID_REVIEW_ID'), auth.userId)
  response.status(204).send()
}
