import { z } from 'zod'

export const adminDisputeListSchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['OPEN', 'UNDER_REVIEW', 'AWAITING_FAMILY', 'AWAITING_HELPER', 'RESOLVED', 'CLOSED']).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  assignedToId: z.string().min(1).optional(),
}).strict()

export const assignDisputeSchema = z.object({
  adminId: z.string().trim().min(1).optional(),
}).strict()

export const disputeStatusSchema = z.object({
  status: z.enum(['UNDER_REVIEW', 'AWAITING_FAMILY', 'AWAITING_HELPER']),
  note: z.string().trim().min(3).max(2_000).optional(),
}).strict()

export const resolveDisputeSchema = z.object({
  resolution: z.enum(['NO_ACTION', 'WARNING_ISSUED', 'PARTIAL_REFUND', 'FULL_REFUND', 'HELPER_COMPENSATED', 'ACCOUNT_SUSPENDED', 'OTHER']),
  resolutionNotes: z.string().trim().min(10).max(5_000),
}).strict()

export const closeDisputeSchema = z.object({
  note: z.string().trim().min(3).max(2_000).optional(),
}).strict()

export const createDisputeSchema = z.object({
  reason: z.string().trim().min(20).max(3_000),
}).strict()

export const participantDisputeListSchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
}).strict()

export const disputeStatementSchema = z.object({
  statement: z.string().trim().min(20).max(5_000),
}).strict()

export type AdminDisputeListInput = z.infer<typeof adminDisputeListSchema>
export type AssignDisputeInput = z.infer<typeof assignDisputeSchema>
export type DisputeStatusInput = z.infer<typeof disputeStatusSchema>
export type ResolveDisputeInput = z.infer<typeof resolveDisputeSchema>
export type CloseDisputeInput = z.infer<typeof closeDisputeSchema>
export type CreateDisputeInput = z.infer<typeof createDisputeSchema>
export type ParticipantDisputeListInput = z.infer<typeof participantDisputeListSchema>
export type DisputeStatementInput = z.infer<typeof disputeStatementSchema>
