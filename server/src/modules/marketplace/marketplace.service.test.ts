import { Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../lib/prisma.js'
import { searchHelpers } from './marketplace.service.js'

vi.mock('../../lib/prisma.js', () => ({
  prisma: {
    helperProfile: { findMany: vi.fn(), count: vi.fn() },
    $transaction: vi.fn(),
  },
}))

describe('marketplace service', () => {
  beforeEach(() => vi.clearAllMocks())

  it('queries approved, active helpers and returns paginated public data', async () => {
    vi.mocked(prisma.helperProfile.findMany).mockReturnValue({ approvedQuery: true } as never)
    vi.mocked(prisma.helperProfile.count).mockReturnValue({ countQuery: true } as never)
    vi.mocked(prisma.$transaction).mockResolvedValueOnce([
      [{
        id: 'helper-1', firstName: 'Nora', lastName: 'King', biography: 'Helpful biography',
        profilePhotoUrl: null, city: 'Toronto', postalCodes: ['M5V'], serviceRadius: 20,
        yearsExperience: 8, languages: ['English'], hourlyRate: new Prisma.Decimal(30),
        hasTransportation: true, identityVerificationStatus: 'VERIFIED', backgroundCheckStatus: 'VERIFIED',
        averageRating: new Prisma.Decimal(4.8), ratingCount: 4,
        services: [{ hourlyRate: new Prisma.Decimal(32), service: { slug: 'laundry', name: 'Laundry' } }], availability: [],
      }], 1,
    ])

    const result = await searchHelpers({ page: 2, pageSize: 12, city: 'Toronto' })

    expect(prisma.helperProfile.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ approvalStatus: 'APPROVED', user: { status: 'ACTIVE' }, city: expect.any(Object) }),
      skip: 12,
      take: 12,
    }))
    expect(result.pagination).toEqual({ page: 2, pageSize: 12, total: 1, totalPages: 1 })
    expect(result.items[0]).toMatchObject({ hourlyRate: 30, averageRating: 4.8 })
    expect(result.items[0]).not.toHaveProperty('phone')
    expect(result.items[0]).not.toHaveProperty('email')
  })
})
