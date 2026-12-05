import { describe, expect, it } from 'vitest'
import { loginSchema, registerSchema } from './auth.schemas.js'

const validRegistration = {
  firstName: 'Maya',
  lastName: 'Johnson',
  email: 'maya@example.com',
  phone: '+1 555 123 4567',
  password: 'StrongPass1!',
  confirmPassword: 'StrongPass1!',
  role: 'FAMILY' as const,
}

describe('authentication schemas', () => {
  it.each(['FAMILY', 'HELPER'] as const)('accepts the %s public role', (role) => {
    expect(registerSchema.safeParse({ ...validRegistration, role }).success).toBe(true)
  })

  it('rejects self-assigned ADMIN registration', () => {
    const result = registerSchema.safeParse({ ...validRegistration, role: 'ADMIN' })
    expect(result.success).toBe(false)
  })

  it('requires names and phone for registration', () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      firstName: '',
      lastName: '',
      phone: '',
    })
    expect(result.success).toBe(false)
  })

  it('normalizes login email without accepting missing credentials', () => {
    expect(loginSchema.parse({ email: ' MAYA@EXAMPLE.COM ', password: 'password' })).toEqual({
      email: 'maya@example.com',
      password: 'password',
    })
    expect(loginSchema.safeParse({ email: 'maya@example.com', password: '' }).success).toBe(false)
  })

  it('requires matching passwords with a special character', () => {
    expect(registerSchema.safeParse({ ...validRegistration, password: 'StrongPass1', confirmPassword: 'Different1!' }).success).toBe(false)
    expect(registerSchema.safeParse({ ...validRegistration, password: 'StrongPass1', confirmPassword: 'StrongPass1' }).success).toBe(false)
  })
})
