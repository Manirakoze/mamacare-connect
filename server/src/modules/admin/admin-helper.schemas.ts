import { z } from 'zod'

export { approvalSchema } from '../marketplace/marketplace.schemas.js'

export const helperReviewReasonSchema = z.object({
  reason: z.string().trim().min(10).max(1000),
}).strict()

export type HelperReviewReasonInput = z.infer<typeof helperReviewReasonSchema>
