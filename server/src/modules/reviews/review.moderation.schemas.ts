import { z } from 'zod'

export const hideReviewSchema = z.object({
  reason: z.string().trim().min(10).max(1_000),
}).strict()

export const restoreReviewSchema = z.object({
  reason: z.string().trim().min(10).max(1_000).optional(),
}).strict()
