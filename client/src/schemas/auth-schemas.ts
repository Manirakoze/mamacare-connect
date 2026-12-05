import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.')),
  password: z.string().min(1, 'Password is required.'),
})

export const registerSchema = z
  .object({
    firstName: z.string().trim().min(2, 'Use at least 2 characters.').max(50),
    lastName: z.string().trim().min(2, 'Use at least 2 characters.').max(50),
    email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.')),
    phone: z.string().trim().max(25).refine((value) => value === '' || value.length >= 7, 'Enter a valid phone number.'),
    role: z.enum(['FAMILY', 'HELPER']),
    password: z
      .string()
      .min(8, 'Use at least 8 characters.')
      .max(128)
      .regex(/[a-z]/, 'Include a lowercase letter.')
      .regex(/[A-Z]/, 'Include an uppercase letter.')
      .regex(/[0-9]/, 'Include a number.')
      .regex(/[^a-zA-Z0-9]/, 'Include a special character.'),
    confirmPassword: z.string().min(1, 'Confirm your password.'),
    acceptTerms: z.literal(true, 'You must accept the terms to continue.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

export type LoginFormValues = z.infer<typeof loginSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>
