import { z } from 'zod'

export const registerSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must contain at least 8 characters.')
    .max(72, 'Password must contain at most 72 characters.')
    .regex(/[a-z]/, 'Password must contain a lowercase letter.')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter.')
    .regex(/[0-9]/, 'Password must contain a number.'),
  role: z.enum(['FAMILY', 'HELPER']),
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(30).optional(),
  city: z.string().trim().max(100).optional(),
})

export const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1, 'Password is required.').max(72),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
