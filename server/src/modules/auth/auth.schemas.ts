import { z } from 'zod'

const publicRoles = ['FAMILY', 'HELPER'] as const

export const registerSchema = z
  .object({
    firstName: z.string().trim().min(2).max(50),
    lastName: z.string().trim().min(2).max(50),
    email: z.string().trim().toLowerCase().pipe(z.email()),
    phone: z.string().trim().min(7).max(25).optional(),
    role: z.enum(publicRoles),
    password: z
      .string()
      .min(8)
      .max(128)
      .regex(/[a-z]/, 'Password must include a lowercase letter.')
      .regex(/[A-Z]/, 'Password must include an uppercase letter.')
      .regex(/[0-9]/, 'Password must include a number.')
      .regex(/[^a-zA-Z0-9]/, 'Password must include a special character.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })
  .transform((input) => ({
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    role: input.role,
    password: input.password,
  }))

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
