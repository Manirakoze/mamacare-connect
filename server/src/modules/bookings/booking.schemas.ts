import { z } from 'zod'

export const createBookingSchema = z.object({
  helperId: z.string().min(1),
  serviceSlug: z.string().trim().min(1),
  date: z.iso.date(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour HH:MM time.'),
  durationMinutes: z.number().int().min(30).max(480).refine((value) => value % 30 === 0, 'Duration must use 30-minute increments.'),
  addressLine1: z.string().trim().min(5).max(200),
  addressLine2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(12),
  notes: z.string().trim().max(1000).optional(),
})

export const bookingActionSchema = z.object({
  reason: z.string().trim().min(3).max(500).optional(),
})

export const bookingListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'DECLINED', 'CANCELLED']).optional(),
})

export type CreateBookingInput = z.infer<typeof createBookingSchema>
