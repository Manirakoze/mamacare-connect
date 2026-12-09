import { z } from 'zod'

export const createBookingSchema = z.object({
  helperId: z.string().min(1),
  serviceSlug: z.string().trim().min(1),
  date: z.iso.date().optional(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour HH:MM time.').optional(),
  startDateTime: z.iso.datetime({ offset: true }),
  endDateTime: z.iso.datetime({ offset: true }),
  durationMinutes: z.number().int().min(120).max(720).refine((value) => value % 30 === 0, 'Duration must use 30-minute increments.'),
  addressLine1: z.string().trim().min(5).max(200),
  addressLine2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(12),
  notes: z.string().trim().max(1000).optional(),
}).strict().superRefine((value, context) => {
  const hasLegacyTime = value.date !== undefined && value.startTime !== undefined
  const hasDirectTime = value.startDateTime !== undefined && value.endDateTime !== undefined
  if (!hasLegacyTime && !hasDirectTime) {
    context.addIssue({ code: 'custom', message: 'Provide startDateTime and endDateTime.' })
  }
  if (hasDirectTime) {
    const start = new Date(value.startDateTime!)
    const end = new Date(value.endDateTime!)
    if (end <= start) context.addIssue({ code: 'custom', message: 'End time must be later than start time.' })
  }
})

export const bookingActionSchema = z.object({
  reason: z.string().trim().min(3).max(500).optional(),
}).strict()

export const bookingCancelSchema = bookingActionSchema.extend({
  reason: z.string().trim().min(3).max(500),
})

export const bookingDeclineSchema = bookingActionSchema.extend({
  reason: z.string().trim().min(3).max(500),
})

export const adminBookingActionSchema = z.object({
  reason: z.string().trim().min(10).max(1000),
}).strict()

export const bookingListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'DECLINED', 'CANCELLED', 'DISPUTED']).optional(),
  upcoming: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
  past: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
}).refine((value) => !(value.upcoming && value.past), 'Choose upcoming or past, not both.')

export type CreateBookingInput = z.infer<typeof createBookingSchema>
