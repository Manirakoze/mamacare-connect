import type { Prisma } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'

type ReviewVisibility = { helperId: string; hiddenAt: Date | null }

async function refreshVisibleRating(
  transaction: Prisma.TransactionClient,
  helperUserId: string,
): Promise<void> {
  const aggregate = await transaction.review.aggregate({
    where: { helperId: helperUserId, hiddenAt: null, deletedAt: null },
    _avg: { rating: true },
    _count: { _all: true },
  })
  await transaction.helperProfile.update({
    where: { userId: helperUserId },
    data: {
      averageRating: aggregate._avg.rating ?? 0,
      ratingCount: aggregate._count._all,
    },
  })
}

export async function hideReview(
  reviewId: string,
  adminId: string,
  reason: string,
): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const [review] = await transaction.$queryRaw<ReviewVisibility[]>`
      SELECT "helperId", "hiddenAt" FROM "Review" WHERE "id" = ${reviewId} AND "deletedAt" IS NULL FOR UPDATE
    `
    if (!review) throw new AppError('Review not found.', 404, 'REVIEW_NOT_FOUND')
    if (review.hiddenAt) {
      throw new AppError('Review is already hidden.', 409, 'REVIEW_ALREADY_HIDDEN')
    }

    await transaction.$executeRaw`
      UPDATE "Review"
      SET "hiddenAt" = ${new Date()}, "hiddenById" = ${adminId}, "hiddenReason" = ${reason},
          "updatedAt" = ${new Date()}
      WHERE "id" = ${reviewId}
    `
    await transaction.reviewModerationAudit.create({
      data: { reviewId, adminId, action: 'HIDE', reason },
    })
    await refreshVisibleRating(transaction, review.helperId)
  })
}

export async function restoreReview(
  reviewId: string,
  adminId: string,
  reason?: string,
): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const [review] = await transaction.$queryRaw<ReviewVisibility[]>`
      SELECT "helperId", "hiddenAt" FROM "Review" WHERE "id" = ${reviewId} AND "deletedAt" IS NULL FOR UPDATE
    `
    if (!review) throw new AppError('Review not found.', 404, 'REVIEW_NOT_FOUND')
    if (!review.hiddenAt) {
      throw new AppError('Review is already visible.', 409, 'REVIEW_ALREADY_VISIBLE')
    }

    await transaction.$executeRaw`
      UPDATE "Review"
      SET "hiddenAt" = NULL, "hiddenById" = NULL, "hiddenReason" = NULL,
          "updatedAt" = ${new Date()}
      WHERE "id" = ${reviewId}
    `
    await transaction.reviewModerationAudit.create({
      data: { reviewId, adminId, action: 'RESTORE', ...(reason ? { reason } : {}) },
    })
    await refreshVisibleRating(transaction, review.helperId)
  })
}

export async function listAdminReviews(cursor?: string, limit = 20) {
  if (cursor) {
    const existing = await prisma.review.findUnique({ where: { id: cursor }, select: { id: true } })
    if (!existing) throw new AppError('Review cursor is invalid.', 400, 'INVALID_REVIEW_CURSOR')
  }
  const records = await prisma.review.findMany({
    select: {
      id: true,
      bookingId: true,
      familyId: true,
      helperId: true,
      rating: true,
      category1Rating: true,
      category2Rating: true,
      category3Rating: true,
      comment: true,
      helperReply: true,
      repliedAt: true,
      hiddenAt: true,
      hiddenReason: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    take: limit + 1,
  })
  const hasMore = records.length > limit
  const reviews = hasMore ? records.slice(0, limit) : records
  return {
    reviews: reviews.map((review) => ({
      ...review,
      communicationRating: review.category1Rating,
      punctualityRating: review.category2Rating,
      serviceQualityRating: review.category3Rating,
    })),
    nextCursor: hasMore ? (reviews.at(-1)?.id ?? null) : null,
  }
}
