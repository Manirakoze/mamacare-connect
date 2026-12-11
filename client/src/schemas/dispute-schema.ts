import { z } from 'zod'
export const disputeSchema = z.object({
  reason: z.string().trim().min(20).max(3_000),
})
export const disputeStatementSchema = z.object({
  statement: z.string().trim().min(20).max(5_000),
})
export type DisputeInput = z.infer<typeof disputeSchema>
