import { z } from 'zod'

const positiveMoney = z.coerce.number().positive().max(1000)
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour HH:MM time.')

export const helperProfileSchema = z.object({
  biography: z.string().trim().min(30).max(2000),
  profilePhotoUrl: z.url().refine((value) => /^https:/.test(value), 'Profile photo must use HTTPS.'),
  yearsExperience: z.coerce.number().int().min(0).max(80),
  languages: z.array(z.string().trim().min(1).max(50)).min(1).max(20),
  hourlyRate: positiveMoney,
  services: z.array(z.object({ serviceSlug: z.string().trim().min(1), hourlyRate: positiveMoney })).min(1).max(20),
  availability: z
    .array(z.object({ dayOfWeek: z.coerce.number().int().min(0).max(6), startTime: time, endTime: time }))
    .min(1)
    .max(28)
    .refine((windows) => windows.every((window) => window.startTime < window.endTime), {
      message: 'Availability end time must be after start time.',
    }),
  city: z.string().trim().min(2).max(100),
  postalCodes: z.array(z.string().trim().min(3).max(12)).min(1).max(50),
  serviceRadius: z.coerce.number().int().min(1).max(500),
  hasTransportation: z.boolean(),
})

export const helperSearchSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
  city: z.string().trim().max(100).optional(),
  service: z.string().trim().max(100).optional(),
  dayOfWeek: z.coerce.number().int().min(0).max(6).optional(),
  language: z.string().trim().max(50).optional(),
  minRate: z.coerce.number().positive().optional(),
  maxRate: z.coerce.number().positive().optional(),
  transportation: z.enum(['true', 'false']).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
})

export const approvalSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'SUSPENDED']),
})

export type HelperProfileInput = z.infer<typeof helperProfileSchema>
