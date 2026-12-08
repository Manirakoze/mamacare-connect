import { describe, expect, it } from 'vitest'
import { env } from '../../lib/env.js'
import {
  helperAvailabilitySchema,
  helperProfilePatchSchema,
  helperServicesSchema,
} from './helper.schemas.js'

describe('helper schemas', () => {
  it('normalizes postal codes and deduplicates trimmed languages', () => {
    const parsed = helperProfilePatchSchema.parse({
      postalCode: ' k1a 0b1 ',
      languages: [' English ', 'English', 'Français'],
    })

    expect(parsed.postalCode).toBe('K1A0B1')
    expect(parsed.languages).toEqual(['English', 'Français'])
  })

  it('rejects fields helpers are not allowed to edit', () => {
    expect(() =>
      helperProfilePatchSchema.parse({ bio: 'Updated biography', approvalStatus: 'APPROVED' }),
    ).toThrow()
  })

  it('rejects biography, experience, and radius values outside their limits', () => {
    expect(() => helperProfilePatchSchema.parse({ bio: 'a'.repeat(1501) })).toThrow()
    expect(() => helperProfilePatchSchema.parse({ yearsOfExperience: 61 })).toThrow()
    expect(() => helperProfilePatchSchema.parse({ serviceRadiusKm: 101 })).toThrow()
  })

  it('rejects hourly rates outside the configured maximum', () => {
    expect(() =>
      helperProfilePatchSchema.parse({ hourlyRate: env.HELPER_HOURLY_RATE_MAX + 1 }),
    ).toThrow()
  })

  it('requires unique service IDs', () => {
    expect(() =>
      helperServicesSchema.parse({
        services: [{ serviceId: 'service-1' }, { serviceId: 'service-1' }],
      }),
    ).toThrow()
  })

  it('accepts multiple non-overlapping periods on the same day', () => {
    const parsed = helperAvailabilitySchema.parse({
      availability: [
        { dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '12:00' },
        { dayOfWeek: 'MONDAY', startTime: '13:00', endTime: '17:00' },
      ],
    })

    expect(parsed.availability).toHaveLength(2)
  })

  it('rejects overlapping periods on the same day', () => {
    expect(() =>
      helperAvailabilitySchema.parse({
        availability: [
          { dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '13:00' },
          { dayOfWeek: 'MONDAY', startTime: '12:30', endTime: '17:00' },
        ],
      }),
    ).toThrow()
  })
})
