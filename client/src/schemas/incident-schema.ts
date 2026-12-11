import { z } from 'zod'
export const incidentSchema = z.object({
  type: z.enum(['SAFETY_CONCERN', 'NO_SHOW', 'PROPERTY_DAMAGE', 'INAPPROPRIATE_BEHAVIOUR', 'PAYMENT_PROBLEM', 'CHILDCARE_CONCERN', 'SERVICE_QUALITY', 'OTHER']),
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().min(20).max(5_000),
  emergencyAcknowledged: z.boolean().refine(Boolean, 'Confirm that this is not an emergency-response channel.'),
})
export const incidentResponseSchema = z.object({ message: z.string().trim().min(1).max(5_000) })
export type IncidentInput = z.infer<typeof incidentSchema>
