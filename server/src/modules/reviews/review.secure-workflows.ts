import type { Prisma } from '@prisma/client'
import { Prisma as PrismaRuntime } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import { createNotification } from '../notifications/notification.service.js'
import { reviewPolicy } from './review.policy.js'
import { getHelperReviewSummary } from './review.service.js'
import type { ReviewListInput, ReviewReplyInput, UpdateReviewInput } from './review.endpoint.schemas.js'
import type { CreateReviewInput } from './review.schemas.js'
import type { PublicReview, ReviewPage, ReviewSummary } from './review.types.js'

const publicReviewSelect = {
  id: true,
  rating: true,
  category1Rating: true,
  category2Rating: true,
  category3Rating: true,
  comment: true,
  helperReply: true,
  repliedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ReviewSelect

type DatabaseReview = Prisma.ReviewGetPayload<{ select: typeof publicReviewSelect }>
type ReviewLock = {
  id: string
  familyId: string
  hiddenAt: Date | null
  helperReply: string | null
  repliedAt: Date | null
}

function serializeReview(review: DatabaseReview): PublicReview {
  return {
    id: review.id,
    rating: review.rating,
    communicationRating: review.category1Rating,
    punctualityRating: review.category2Rating,
    serviceQualityRating: review.category3Rating,
    comment: review.comment,
    helperReply: review.helperReply,
    repliedAt: review.repliedAt,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  }
}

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

function requireEditWindow(createdAt: Date): void {
  if (Date.now() > createdAt.getTime() + reviewPolicy.editWindowMinutes * 60_000) {
    throw new AppError('The review edit period has expired.', 409, 'REVIEW_EDIT_WINDOW_EXPIRED')
  }
}

export async function createBookingReview(
  bookingId: string,
  familyId: string,
  input: CreateReviewInput,
): Promise<PublicReview> {
  try {
    return await prisma.$transaction(async (transaction) => {
      const booking = await transaction.booking.findUnique({
        where: { id: bookingId },
        select: { familyId: true, helperId: true, status: true, completedAt: true },
      })
      if (!booking || booking.familyId !== familyId) {
        throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND')
      }
      if (booking.helperId === familyId) {
        throw new AppError('Helpers cannot review themselves.', 403, 'REVIEW_SELF_FORBIDDEN')
      }
      if (booking.status !== 'COMPLETED') {
        throw new AppError('Only completed bookings can be reviewed.', 409, 'BOOKING_NOT_COMPLETED')
      }
      if (
        !booking.completedAt ||
        Date.now() > booking.completedAt.getTime() + reviewPolicy.submissionPeriodDays * 86_400_000
      ) {
        throw new AppError(
          'The review submission period has expired.',
          409,
          'REVIEW_SUBMISSION_WINDOW_EXPIRED',
        )
      }

      const review = await transaction.review.create({
        data: {
          bookingId,
          familyId,
          helperId: booking.helperId,
          rating: input.rating,
          ...(input.communicationRating !== undefined
            ? { category1Rating: input.communicationRating }
            : {}),
          ...(input.punctualityRating !== undefined
            ? { category2Rating: input.punctualityRating }
            : {}),
          ...(input.serviceQualityRating !== undefined
            ? { category3Rating: input.serviceQualityRating }
            : {}),
          ...(input.comment !== undefined ? { comment: input.comment || null } : {}),
        },
        select: publicReviewSelect,
      })
      await refreshVisibleRating(transaction, booking.helperId)
      await createNotification(
        {
          userId: booking.helperId,
          type: 'REVIEW_RECEIVED',
          title: 'New review received',
          message: 'A family reviewed your completed booking.',
          link: `/bookings/${bookingId}`,
        },
        transaction,
      )
      return serializeReview(review)
    })
  } catch (error) {
    if (error instanceof PrismaRuntime.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError('This booking already has a review.', 409, 'REVIEW_ALREADY_EXISTS')
    }
    throw error
  }
}

export async function listHelperReviews(
  helperProfileId: string,
  input: ReviewListInput,
): Promise<ReviewPage & { reviewSummary: ReviewSummary }> {
  const helper = await prisma.helperProfile.findFirst({
    where: {
      id: helperProfileId,
      isApproved: true,
      approvalStatus: 'APPROVED',
      user: { status: 'ACTIVE' },
    },
    select: { userId: true },
  })
  if (!helper) throw new AppError('Helper not found.', 404, 'HELPER_NOT_FOUND')

  if (input.cursor) {
    const cursor = await prisma.review.findFirst({
      where: { id: input.cursor, helperId: helper.userId, hiddenAt: null, deletedAt: null },
      select: { id: true },
    })
    if (!cursor) throw new AppError('Review cursor is invalid.', 400, 'INVALID_REVIEW_CURSOR')
  }

  const [records, reviewSummary] = await Promise.all([
    prisma.review.findMany({
      where: { helperId: helper.userId, hiddenAt: null, deletedAt: null },
      select: publicReviewSelect,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
      take: input.limit + 1,
    }),
    getHelperReviewSummary(helper.userId),
  ])
  const hasMore = records.length > input.limit
  const page = hasMore ? records.slice(0, input.limit) : records

  return {
    reviews: page.map(serializeReview),
    nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null,
    reviewSummary,
  }
}

export async function updateReview(
  reviewId: string,
  familyId: string,
  input: UpdateReviewInput,
): Promise<PublicReview> {
  return prisma.$transaction(async (transaction) => {
    const review = await transaction.review.findFirst({
      where: { id: reviewId, familyId, hiddenAt: null, deletedAt: null },
      select: { id: true, helperId: true, createdAt: true },
    })
    if (!review) throw new AppError('Review not found.', 404, 'REVIEW_NOT_FOUND')
    requireEditWindow(review.createdAt)
    const updated = await transaction.review.update({
      where: { id: reviewId },
      data: {
        ...(input.rating !== undefined ? { rating: input.rating } : {}),
        ...(input.communicationRating !== undefined
          ? { category1Rating: input.communicationRating }
          : {}),
        ...(input.punctualityRating !== undefined
          ? { category2Rating: input.punctualityRating }
          : {}),
        ...(input.serviceQualityRating !== undefined
          ? { category3Rating: input.serviceQualityRating }
          : {}),
        ...(input.comment !== undefined ? { comment: input.comment || null } : {}),
      },
      select: publicReviewSelect,
    })
    await refreshVisibleRating(transaction, review.helperId)
    return serializeReview(updated)
  })
}

export async function replyToReview(
  reviewId: string,
  helperId: string,
  input: ReviewReplyInput,
): Promise<PublicReview> {
  return prisma.$transaction(async (transaction) => {
    const [review] = await transaction.$queryRaw<ReviewLock[]>`
      SELECT "id", "familyId", "hiddenAt", "helperReply", "repliedAt"
      FROM "Review"
      WHERE "id" = ${reviewId} AND "helperId" = ${helperId} AND "deletedAt" IS NULL
      FOR UPDATE
    `
    if (!review || review.hiddenAt) throw new AppError('Review not found.', 404, 'REVIEW_NOT_FOUND')
    if (review.repliedAt || review.helperReply) {
      throw new AppError('A reply has already been submitted.', 409, 'REVIEW_REPLY_EXISTS')
    }

    const repliedAt = new Date()
    const updated = await transaction.review.update({
      where: { id: reviewId },
      data: { helperReply: input.reply, repliedAt, updatedAt: repliedAt },
      select: publicReviewSelect,
    })
    await createNotification(
      {
        userId: review.familyId,
        type: 'SYSTEM',
        title: 'Helper replied to your review',
        message: 'Your helper has responded to your review.',
        link: '/bookings',
      },
      transaction,
    )
    return serializeReview(updated)
  })
}

export async function deleteReview(reviewId: string, familyId: string): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const review = await transaction.review.findFirst({
      where: { id: reviewId, familyId, hiddenAt: null, deletedAt: null },
      select: { id: true, helperId: true, createdAt: true },
    })
    if (!review) throw new AppError('Review not found.', 404, 'REVIEW_NOT_FOUND')
    requireEditWindow(review.createdAt)
    await transaction.review.update({
      where: { id: reviewId },
      data: { deletedAt: new Date() },
    })
  })
}
