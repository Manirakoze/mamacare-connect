import { Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import { reviewHelper } from './admin-helper.service.js'

vi.mock('../../lib/prisma.js', () => {
  const transaction = {
    helperProfile: { findUnique: vi.fn(), update: vi.fn() },
    user: { update: vi.fn() },
    helperReviewAudit: { create: vi.fn() },
  }
  return {
    prisma: {
      ...transaction,
      $transaction: vi.fn(async (callback) => callback(transaction)),
    },
  }
})

const completeCandidate = {
  id: 'helper-1',
  userId: 'helper-user-1',
  approvalStatus: 'PENDING',
  bio: 'Experienced helper biography.',
  biography: 'Experienced helper biography.',
  profilePhotoUrl: 'https://example.com/photo.jpg',
  city: 'Edmonton',
  hourlyRate: new Prisma.Decimal(28),
  postalCode: 'T5J0N3',
  postalCodes: ['T5J0N3'],
  languages: ['English'],
  identityVerificationStatus: 'APPROVED',
  backgroundCheckStatus: 'APPROVED',
  services: [{ id: 'helper-service-1' }],
  availability: [{ id: 'availability-1' }],
  user: { status: 'ACTIVE' },
}

describe('reviewHelper', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each([
    ['identityVerified', { identityVerificationStatus: 'PENDING' }],
    ['backgroundCheckApproved', { backgroundCheckStatus: 'PENDING' }],
    ['hasService', { services: [] }],
    ['hasAvailability', { availability: [] }],
    ['profileComplete', { languages: [] }],
    ['userNotSuspended', { user: { status: 'SUSPENDED' } }],
  ] as const)('rejects approval when %s is incomplete', async (missing, changes) => {
    vi.mocked(prisma.helperProfile.findUnique).mockResolvedValueOnce({
      ...completeCandidate,
      ...changes,
    } as never)

    await expect(reviewHelper('helper-1', 'admin-1', 'APPROVED')).rejects.toMatchObject({
      statusCode: 409,
      code: 'INCOMPLETE_HELPER_APPROVAL',
      details: { missingPrerequisites: [missing] },
    } satisfies Partial<AppError>)
    expect(prisma.helperProfile.update).not.toHaveBeenCalled()
  })

  it('approves a helper when every prerequisite is satisfied', async () => {
    vi.mocked(prisma.helperProfile.findUnique).mockResolvedValueOnce(completeCandidate as never)
    vi.mocked(prisma.helperProfile.update).mockResolvedValueOnce({
      id: 'helper-1',
      approvalStatus: 'APPROVED',
      approvedAt: new Date(),
    } as never)

    const result = await reviewHelper('helper-1', 'admin-1', 'APPROVED')

    expect(result.approvalStatus).toBe('APPROVED')
    expect(prisma.helperProfile.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ isApproved: true }) }),
    )
    expect(prisma.helperReviewAudit.create).toHaveBeenCalled()
  })

  it('records a rejection audit entry and saves the reason', async () => {
    vi.mocked(prisma.helperProfile.findUnique).mockResolvedValueOnce(completeCandidate as never)
    vi.mocked(prisma.helperProfile.update).mockResolvedValueOnce({
      id: 'helper-1',
      approvalStatus: 'REJECTED',
      approvedAt: null,
    } as never)

    await reviewHelper('helper-1', 'admin-1', 'REJECTED', 'Profile photograph is too unclear.')

    expect(prisma.helperProfile.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          isApproved: false,
          rejectionReason: 'Profile photograph is too unclear.',
        }),
      }),
    )
    expect(prisma.helperReviewAudit.create).toHaveBeenCalled()
  })

  it('suspends the related user and preserves the helper profile', async () => {
    vi.mocked(prisma.helperProfile.findUnique).mockResolvedValueOnce(completeCandidate as never)
    vi.mocked(prisma.helperProfile.update).mockResolvedValueOnce({
      id: 'helper-1',
      approvalStatus: 'SUSPENDED',
      approvedAt: null,
    } as never)

    await reviewHelper('helper-1', 'admin-1', 'SUSPENDED', 'Repeated marketplace policy violations.')

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: completeCandidate.userId },
      data: { status: 'SUSPENDED' },
    })
    expect(prisma.helperReviewAudit.create).toHaveBeenCalled()
  })
})
