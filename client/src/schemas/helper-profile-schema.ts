import { z } from 'zod'

export const helperProfileSchema = z.object({
  bio: z.string().trim().max(1500),
  profilePhotoUrl: z.union([z.url().refine((value) => value.startsWith('https://')), z.literal(''), z.null()]),
  yearsOfExperience: z.number().int().min(0).max(60),
  hourlyRate: z.number().positive().max(1000),
  city: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(12),
  serviceRadiusKm: z.number().int().min(1).max(100),
  languages: z.array(z.string().trim().min(1)).transform((values) => [...new Set(values)]),
  hasTransportation: z.boolean(),
})

export type HelperProfileFormValues = z.input<typeof helperProfileSchema>
