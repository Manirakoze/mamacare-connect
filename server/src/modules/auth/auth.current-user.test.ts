import { beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../lib/prisma.js'
import { getCurrentUser } from './auth.service.js'

vi.mock('../../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
  },
}))

const findUnique = vi.mocked(prisma.user.findUnique)

describe('getCurrentUser', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns safe family data with the applicable profile', async () => {
    findUnique.mockResolvedValueOnce({
      id: 'family-user',
      firstName: 'Maya',
      lastName: 'Johnson',
      email: 'maya@example.com',
      phone: '+1 555 123 4567',
      role: 'FAMILY',
      status: 'ACTIVE',
      familyProfile: { id: 'family-profile', city: 'Toronto', postalCode: 'M5V 1A1' },
      helperProfile: null,
    } as never)

    const result = await getCurrentUser('family-user')

    expect(result).toEqual({
      id: 'family-user',
      firstName: 'Maya',
      lastName: 'Johnson',
      email: 'maya@example.com',
      phone: '+1 555 123 4567',
      role: 'FAMILY',
      status: 'ACTIVE',
      profile: {
        kind: 'FAMILY',
        id: 'family-profile',
        city: 'Toronto',
        postalCode: 'M5V 1A1',
      },
    })
    expect(result).not.toHaveProperty('passwordHash')
  })

  it('returns helper approval status without verification documents', async () => {
    findUnique.mockResolvedValueOnce({
      id: 'helper-user',
      firstName: 'Nora',
      lastName: 'King',
      email: 'nora@example.com',
      phone: null,
      role: 'HELPER',
      status: 'ACTIVE',
      familyProfile: null,
      helperProfile: { id: 'helper-profile', city: 'Toronto', approvalStatus: 'PENDING' },
    } as never)

    const result = await getCurrentUser('helper-user')

    expect(result.profile).toEqual({
      kind: 'HELPER',
      id: 'helper-profile',
      city: 'Toronto',
      approvalStatus: 'PENDING',
    })
    expect(result).not.toHaveProperty('identityVerificationDocument')
    expect(result).not.toHaveProperty('backgroundCheckDocument')
  })
})
