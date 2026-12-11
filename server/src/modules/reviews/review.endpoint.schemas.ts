import { z } from 'zod'
import { createReviewSchema } from './review.schemas.js'

export const updateReviewSchema = createReviewSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'Provide at least one review field.',
)

export const reviewReplySchema = z.object({
  reply: z.string().trim().min(1, 'Reply cannot be empty.').max(1_000),
}).strict()

export const reviewListSchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
}).strict()

export type UpdateReviewInput = z.infer<typeof updateReviewSchema>
export type ReviewReplyInput = z.infer<typeof reviewReplySchema>
export type ReviewListInput = z.infer<typeof reviewListSchema>
