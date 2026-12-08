import { z } from 'zod'

const positiveMoney = z.coerce.number().positive().max(1000)
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour HH:MM time.')
const dayOfWeek = z.enum([
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
])

export const helperProfileSchema = z.object({
  bio: z.string().trim().min(30).max(2000),
  profilePhotoUrl: z.url().refine((value) => /^https:/.test(value), 'Profile photo must use HTTPS.'),
  yearsOfExperience: z.coerce.number().int().min(0).max(80),
  languages: z.array(z.string().trim().min(1).max(50)).min(1).max(20),
  hourlyRate: positiveMoney,
  services: z.array(z.object({ serviceSlug: z.string().trim().min(1), hourlyRate: positiveMoney })).min(1).max(20),
  availability: z
    .array(z.object({ dayOfWeek, startTime: time, endTime: time }))
    .min(1)
    .max(28)
    .refine((windows) => windows.every((window) => window.startTime < window.endTime), {
      message: 'Availability end time must be after start time.',
    }),
  city: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(12),
  serviceRadiusKm: z.coerce.number().int().min(1).max(500),
  hasTransportation: z.boolean(),
  postalCodes: z.array(z.string().trim().min(3).max(12)).max(50).optional(),
})

export const helperSearchSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(48).default(12),
    city: z.string().trim().max(100).optional(),
    service: z.string().trim().max(100).optional(),
    dayOfWeek: dayOfWeek.optional(),
    language: z.string().trim().max(50).optional(),
    minRate: z.coerce.number().positive().optional(),
    maxRate: z.coerce.number().positive().optional(),
    hasTransportation: z.enum(['true', 'false']).optional(),
    transportation: z.enum(['true', 'false']).optional(),
    minRating: z.coerce.number().min(0).max(5).optional(),
    sort: z.enum(['rating-desc', 'rate-asc', 'rate-desc', 'experience-desc', 'newest']).default('rating-desc'),
  })
  .refine(
    (filters) =>
      filters.minRate === undefined ||
      filters.maxRate === undefined ||
      filters.minRate <= filters.maxRate,
    { message: 'minRate cannot exceed maxRate.', path: ['minRate'] },
  )

export const approvalSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'SUSPENDED']),
})

export type HelperProfileInput = z.infer<typeof helperProfileSchema>
