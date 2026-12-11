import { z } from 'zod'
const rating = z.number().int().min(1).max(5)
export const reviewSchema = z.object({
  rating,
  communicationRating: rating.optional(),
  punctualityRating: rating.optional(),
  serviceQualityRating: rating.optional(),
  comment: z.string().trim().max(2_000).optional(),
})
export const reviewReplySchema = z.object({ reply: z.string().trim().min(1).max(1_000) })
export type ReviewInput = z.infer<typeof reviewSchema>
