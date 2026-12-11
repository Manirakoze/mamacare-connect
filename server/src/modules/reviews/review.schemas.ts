import { z } from 'zod'

const ratingSchema = z.number().int().min(1).max(5)

export const createReviewSchema = z.object({
  rating: ratingSchema,
  communicationRating: ratingSchema.optional(),
  punctualityRating: ratingSchema.optional(),
  serviceQualityRating: ratingSchema.optional(),
  comment: z.string().trim().max(2_000, 'Comment cannot exceed 2,000 characters.').optional(),
}).strict()

export type CreateReviewInput = z.infer<typeof createReviewSchema>
