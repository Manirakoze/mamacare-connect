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
        hasTransportation: true, identityVerificationStatus: 'APPROVED', backgroundCheckStatus: 'APPROVED',
        vulnerableSectorStatus: 'PENDING', firstAidStatus: 'APPROVED',
        averageRating: new Prisma.Decimal(4.8), ratingCount: 4,
        services: [{ customHourlyRate: new Prisma.Decimal(32), service: { id: 'service-1', slug: 'laundry', name: 'Laundry' } }], availability: [],
      }], 1,
    ])

    const result = await searchHelpers({
      page: 2,
      pageSize: 12,
      city: 'Toronto',
      hasTransportation: 'true',
      sort: 'rating-desc',
    })

    expect(prisma.helperProfile.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        isApproved: true,
        approvalStatus: 'APPROVED',
        user: { status: 'ACTIVE' },
        city: expect.any(Object),
        hasTransportation: true,
      }),
      select: expect.objectContaining({
        services: expect.objectContaining({ where: { service: { isActive: true } } }),
      }),
      skip: 12,
      take: 12,
    }))
    expect(result.pagination).toEqual({ page: 2, pageSize: 12, totalItems: 1, totalPages: 1 })
    expect(result.data[0]).toMatchObject({ hourlyRate: 30, isIdentityVerified: true })
    expect(result.data[0]).not.toHaveProperty('phone')
    expect(result.data[0]).not.toHaveProperty('email')
    expect(result.data[0]).not.toHaveProperty('lastName')
    expect(result.data[0]).not.toHaveProperty('identityVerificationStatus')
    expect(result.data[0]).toMatchObject({
      services: [expect.objectContaining({ id: expect.any(String), slug: 'laundry', name: 'Laundry', hourlyRate: 32 })],
    })
  })
})
