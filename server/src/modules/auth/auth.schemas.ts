import { z } from 'zod'

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z
    .string()
    .min(8, 'Password must contain at least 8 characters.')
    .max(72, 'Password must contain at most 72 characters.')
    .regex(/[a-z]/, 'Password must contain a lowercase letter.')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter.')
    .regex(/[0-9]/, 'Password must contain a number.'),
  role: z.enum(['FAMILY', 'HELPER']),
  firstName: z.string().trim().min(1, 'First name is required.').max(50),
  lastName: z.string().trim().min(1, 'Last name is required.').max(50),
  phone: z
    .string()
    .trim()
    .regex(/^[+()\d\s-]{7,30}$/, 'Enter a valid phone number.'),
  city: z.string().trim().max(100).optional(),
})

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1, 'Password is required.').max(72),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
