import { z } from 'zod'
import { env } from '../../lib/env.js'

export {
  approvalSchema,
  helperProfileSchema,
  helperSearchSchema,
} from '../marketplace/marketplace.schemas.js'
export type { HelperProfileInput } from '../marketplace/marketplace.schemas.js'

const positiveMoney = z.coerce.number().positive().max(env.HELPER_HOURLY_RATE_MAX)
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

export const helperProfilePatchSchema = z
  .object({
    bio: z.string().trim().max(1500).optional(),
    profilePhotoUrl: z
      .url()
      .refine((value) => value.startsWith('https://'), 'Profile photo must use HTTPS.')
      .nullable()
      .optional(),
    yearsOfExperience: z.coerce.number().int().min(0).max(60).optional(),
    languages: z
      .array(z.string().trim().min(1).max(50))
      .max(20)
      .transform((values) => [...new Set(values.map((value) => value.trim()))])
      .optional(),
    hourlyRate: positiveMoney.optional(),
    city: z.string().trim().min(2).max(100).optional(),
    postalCode: z
      .string()
      .trim()
      .transform((value) => value.replace(/\s+/g, '').toUpperCase())
      .pipe(z.string().min(3).max(12))
      .optional(),
    serviceRadiusKm: z.coerce.number().int().min(1).max(100).optional(),
    hasTransportation: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one profile field is required.')

export const helperServicesSchema = z.object({
  services: z
    .array(
      z.object({
        serviceId: z.string().trim().min(1),
        customHourlyRate: positiveMoney.optional(),
      }),
    )
    .max(20)
    .refine(
      (services) => new Set(services.map((service) => service.serviceId)).size === services.length,
      'Each service may be selected only once.',
    ),
})

export const helperAvailabilitySchema = z.object({
  availability: z
    .array(z.object({ dayOfWeek, startTime: time, endTime: time }))
    .max(28)
    .superRefine((windows, context) => {
      for (const window of windows) {
        if (window.startTime >= window.endTime) {
          context.addIssue({
            code: 'custom',
            message: 'Availability end time must be after start time.',
          })
        }
      }

      const byDay = new Map<string, typeof windows>()
      for (const window of windows) {
        const dayWindows = byDay.get(window.dayOfWeek) ?? []
        dayWindows.push(window)
        byDay.set(window.dayOfWeek, dayWindows)
      }
      for (const dayWindows of byDay.values()) {
        const sorted = [...dayWindows].sort((left, right) =>
          left.startTime.localeCompare(right.startTime),
        )
        for (let index = 1; index < sorted.length; index += 1) {
          if (sorted[index]!.startTime < sorted[index - 1]!.endTime) {
            context.addIssue({
              code: 'custom',
              message: 'Availability periods on the same day cannot overlap.',
            })
            break
          }
        }
      }
    }),
})

export type HelperProfilePatchInput = z.infer<typeof helperProfilePatchSchema>
export type HelperServicesInput = z.infer<typeof helperServicesSchema>
export type HelperAvailabilityInput = z.infer<typeof helperAvailabilitySchema>
