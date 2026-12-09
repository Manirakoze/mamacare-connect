import { z } from 'zod'

export const bookingSchema = z.object({
  helperId: z.string().min(1),
  serviceId: z.string().min(1, 'Select a service.'),
  date: z.iso.date(),
  startTime: z.string().regex(/^\d{2}:(00|30)$/, 'Choose a 30-minute start interval.'),
  durationMinutes: z.number().int().min(120).max(720).refine((value) => value % 30 === 0),
  serviceAddress: z.string().trim().min(5, 'Enter the service address.').max(200),
  city: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(12),
  specialInstructions: z.string().trim().max(1000).optional(),
  cancellationPolicyAccepted: z.boolean().refine(Boolean, 'You must accept the cancellation policy.'),
}).refine((value) => new Date(`${value.date}T${value.startTime}:00`).getTime() > Date.now(), {
  message: 'Choose a future date and time.',
  path: ['startTime'],
})

export type BookingFormValues = z.infer<typeof bookingSchema>
