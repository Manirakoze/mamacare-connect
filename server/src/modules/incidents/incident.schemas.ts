import { z } from 'zod'

export const createIncidentSchema = z.object({
  type: z.enum([
    'SAFETY_CONCERN',
    'NO_SHOW',
    'PROPERTY_DAMAGE',
    'INAPPROPRIATE_BEHAVIOUR',
    'PAYMENT_PROBLEM',
    'CHILDCARE_CONCERN',
    'SERVICE_QUALITY',
    'OTHER',
  ]),
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().min(20).max(5_000),
}).strict()

export const incidentListSchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
}).strict()

export const incidentResponseSchema = z.object({
  message: z.string().trim().min(1).max(5_000),
}).strict()

export type CreateIncidentInput = z.infer<typeof createIncidentSchema>
export type IncidentListInput = z.infer<typeof incidentListSchema>
export type IncidentResponseInput = z.infer<typeof incidentResponseSchema>
