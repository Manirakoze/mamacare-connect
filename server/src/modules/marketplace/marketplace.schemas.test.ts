import { describe, expect, it } from 'vitest'
import { approvalSchema, helperProfileSchema, helperSearchSchema } from './marketplace.schemas.js'

const validProfile = {
  bio: 'Experienced family-support helper focused on dependable household assistance.',
  profilePhotoUrl: 'https://images.example.com/helper.jpg',
  yearsOfExperience: 8,
  languages: ['English', 'Spanish'],
  hourlyRate: 30,
  services: [{ serviceSlug: 'meal-preparation', hourlyRate: 35 }],
  availability: [{ dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '17:00' }],
  city: 'Toronto',
  postalCode: 'M5V',
  serviceRadiusKm: 25,
  hasTransportation: true,
}

describe('marketplace schemas', () => {
  it('accepts a complete helper profile', () => {
    expect(helperProfileSchema.safeParse(validProfile).success).toBe(true)
  })

  it('rejects insecure profile photo URLs', () => {
    expect(helperProfileSchema.safeParse({ ...validProfile, profilePhotoUrl: 'http://example.com/photo.jpg' }).success).toBe(false)
  })

  it('rejects invalid availability ranges', () => {
    const result = helperProfileSchema.safeParse({ ...validProfile, availability: [{ dayOfWeek: 'MONDAY', startTime: '17:00', endTime: '09:00' }] })
    expect(result.success).toBe(false)
  })

  it('validates pagination and rate filters', () => {
    expect(helperSearchSchema.parse({ page: '2', pageSize: '24', minRate: '20' })).toMatchObject({ page: 2, pageSize: 24, minRate: 20 })
    expect(helperSearchSchema.safeParse({ page: 0 }).success).toBe(false)
  })

  it('supports requested filters and sort values', () => {
    expect(helperSearchSchema.parse({
      city: 'Edmonton',
      hasTransportation: 'true',
      sort: 'rating-desc',
    })).toMatchObject({ city: 'Edmonton', hasTransportation: 'true', sort: 'rating-desc' })
    expect(helperSearchSchema.safeParse({ minRate: 40, maxRate: 20 }).success).toBe(false)
    expect(helperSearchSchema.safeParse({ sort: 'unknown' }).success).toBe(false)
  })

  it('allows only defined administrator approval states', () => {
    expect(approvalSchema.safeParse({ status: 'APPROVED' }).success).toBe(true)
    expect(approvalSchema.safeParse({ status: 'PENDING' }).success).toBe(false)
  })
})
