import { beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../lib/prisma.js'
import { hideReview } from './review.moderation.service.js'

vi.mock('../../lib/prisma.js', () => ({
  prisma: {
    helperProfile: { update: vi.fn() },
    review: { aggregate: vi.fn() },
    reviewModerationAudit: { create: vi.fn() },
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
    $executeRaw: vi.fn(),
  },
}))

describe('hideReview', () => {
  beforeEach(() => vi.clearAllMocks())

  it('hides and recalculates', async () => {
    vi.mocked(prisma.$queryRaw)
      .mockResolvedValueOnce([{ helperId: 'helper-1', hiddenAt: null }])
      .mockResolvedValueOnce([{ averageRating: 4.5, total: 2n }])
    vi.mocked(prisma.review.aggregate).mockResolvedValueOnce({
      _avg: { rating: 4.5 }, _count: { _all: 2 },
    } as never)
    vi.mocked(prisma.$executeRaw).mockResolvedValueOnce(1)
    const transactionMock = prisma.$transaction as unknown as ReturnType<typeof vi.fn>
    transactionMock.mockImplementation(async (operation: (client: typeof prisma) => Promise<unknown>) =>
      operation(prisma),
    )

    await expect(
      hideReview('review-1', 'admin-1', 'Contains disallowed personal information.'),
    ).resolves.toBeUndefined()
    expect(prisma.reviewModerationAudit.create).toHaveBeenCalledWith({
      data: {
        reviewId: 'review-1',
        adminId: 'admin-1',
        action: 'HIDE',
        reason: 'Contains disallowed personal information.',
      },
    })
  })
})
