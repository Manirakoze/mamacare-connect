import { z } from 'zod'

export const adminIncidentListSchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['OPEN', 'UNDER_REVIEW', 'NEEDS_INFORMATION', 'RESOLVED', 'CLOSED']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  type: z.enum(['SAFETY_CONCERN', 'NO_SHOW', 'PROPERTY_DAMAGE', 'INAPPROPRIATE_BEHAVIOUR', 'PAYMENT_PROBLEM', 'CHILDCARE_CONCERN', 'SERVICE_QUALITY', 'OTHER']).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  assignedToId: z.string().min(1).optional(),
}).strict()

export const assignIncidentSchema = z.object({
  adminId: z.string().trim().min(1).optional(),
}).strict()

export const incidentStatusSchema = z.object({
  status: z.enum(['OPEN', 'UNDER_REVIEW', 'NEEDS_INFORMATION']),
  note: z.string().trim().min(3).max(2_000).optional(),
}).strict()

export const incidentPrioritySchema = z.object({
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
}).strict()

export const resolveIncidentSchema = z.object({
  resolution: z.string().trim().min(10).max(5_000),
  close: z.boolean().default(false),
}).strict()

export const adminIncidentResponseSchema = z.object({
  message: z.string().trim().min(1).max(5_000),
}).strict()

export const adminIncidentNoteSchema = z.object({
  adminNotes: z.string().trim().max(5_000),
}).strict()

export type AdminIncidentListInput = z.infer<typeof adminIncidentListSchema>
export type AssignIncidentInput = z.infer<typeof assignIncidentSchema>
export type IncidentStatusInput = z.infer<typeof incidentStatusSchema>
export type IncidentPriorityInput = z.infer<typeof incidentPrioritySchema>
export type ResolveIncidentInput = z.infer<typeof resolveIncidentSchema>
export type AdminIncidentResponseInput = z.infer<typeof adminIncidentResponseSchema>
export type AdminIncidentNoteInput = z.infer<typeof adminIncidentNoteSchema>
