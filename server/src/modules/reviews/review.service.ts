import { prisma } from '../../lib/prisma.js'
import type { RatingDistribution, ReviewSummary } from './review.types.js'

function emptyDistribution(): RatingDistribution {
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
}

export async function getHelperReviewSummary(helperId: string): Promise<ReviewSummary> {
  const groups = await prisma.review.groupBy({
    by: ['rating'],
    where: { helperId, hiddenAt: null, deletedAt: null },
    _count: { _all: true },
  })
  const ratingDistribution = groups.reduce<RatingDistribution>((distribution, group) => {
    if (group.rating >= 1 && group.rating <= 5) {
      distribution[group.rating as keyof RatingDistribution] = group._count._all
    }
    return distribution
  }, emptyDistribution())
  const totalVisibleReviews = groups.reduce((total, group) => total + group._count._all, 0)
  const weightedRating = groups.reduce(
    (total, group) => total + group.rating * group._count._all,
    0,
  )

  return {
    averageRating:
      totalVisibleReviews === 0 ? 0 : Number((weightedRating / totalVisibleReviews).toFixed(2)),
    totalVisibleReviews,
    ratingDistribution,
  }
}
