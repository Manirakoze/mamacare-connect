import { beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../lib/prisma.js'
import { getHelperReviewSummary } from './review.service.js'

vi.mock('../../lib/prisma.js', () => ({
  prisma: { review: { groupBy: vi.fn() } },
}))

describe('getHelperReviewSummary', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns the average, total visible reviews, and distribution from one grouped query', async () => {
    vi.mocked(prisma.review.groupBy).mockResolvedValueOnce([
      { rating: 5, _count: { _all: 3 } },
      { rating: 4, _count: { _all: 2 } },
      { rating: 2, _count: { _all: 1 } },
    ] as never)

    await expect(getHelperReviewSummary('helper-user')).resolves.toEqual({
      averageRating: 4.17,
      totalVisibleReviews: 6,
      ratingDistribution: { 1: 0, 2: 1, 3: 0, 4: 2, 5: 3 },
    })
    expect(prisma.review.groupBy).toHaveBeenCalledWith({
      by: ['rating'],
      where: { helperId: 'helper-user', hiddenAt: null, deletedAt: null },
      _count: { _all: true },
    })
  })

  it('returns zero values when a helper has no visible reviews', async () => {
    vi.mocked(prisma.review.groupBy).mockResolvedValueOnce([] as never)

    await expect(getHelperReviewSummary('helper-user')).resolves.toEqual({
      averageRating: 0,
      totalVisibleReviews: 0,
      ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    })
  })
})
