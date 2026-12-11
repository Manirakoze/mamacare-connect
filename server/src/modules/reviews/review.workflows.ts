import type { Prisma } from '@prisma/client'
import { Prisma as PrismaRuntime } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import { createNotification } from '../notifications/notification.service.js'
import type { CreateReviewInput } from './review.schemas.js'
import type {
  ReviewListInput,
  ReviewReplyInput,
  UpdateReviewInput,
} from './review.endpoint.schemas.js'
import type { PublicReview, ReviewPage } from './review.types.js'

const publicReviewSelect = {
  id: true,
  rating: true,
  category1Rating: true,
  category2Rating: true,
  category3Rating: true,
  comment: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ReviewSelect

type DatabaseReview = Prisma.ReviewGetPayload<{ select: typeof publicReviewSelect }>
type ReviewReply = { id: string; helperReply: string | null; repliedAt: Date | null }

function serializeReview(review: DatabaseReview, reply?: ReviewReply): PublicReview {
  return {
    id: review.id,
    rating: review.rating,
    communicationRating: review.category1Rating,
    punctualityRating: review.category2Rating,
    serviceQualityRating: review.category3Rating,
    comment: review.comment,
    helperReply: reply?.helperReply ?? null,
    repliedAt: reply?.repliedAt ?? null,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  }
}

async function loadReply(
  client: Prisma.TransactionClient | typeof prisma,
  reviewId: string,
): Promise<ReviewReply | undefined> {
  const rows = await client.$queryRaw<ReviewReply[]>`
    SELECT "id", "helperReply", "repliedAt" FROM "Review" WHERE "id" = ${reviewId}
  `
  return rows[0]
}

async function refreshHelperRating(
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

export async function createBookingReview(
  bookingId: string,
  familyId: string,
  input: CreateReviewInput,
): Promise<PublicReview> {
  try {
    return await prisma.$transaction(async (transaction) => {
      const booking = await transaction.booking.findUnique({
        where: { id: bookingId },
        select: { familyId: true, helperId: true, status: true },
      })
      if (!booking || booking.familyId !== familyId) {
        throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND')
      }
      if (booking.status !== 'COMPLETED') {
        throw new AppError('Only completed bookings can be reviewed.', 409, 'BOOKING_NOT_COMPLETED')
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
      await refreshHelperRating(transaction, booking.helperId)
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
  helperId: string,
  input: ReviewListInput,
): Promise<ReviewPage> {
  const helper = await prisma.helperProfile.findFirst({
    where: {
      id: helperId,
      isApproved: true,
      approvalStatus: 'APPROVED',
      user: { status: 'ACTIVE' },
    },
    select: { userId: true },
  })
  if (!helper) throw new AppError('Helper not found.', 404, 'HELPER_NOT_FOUND')

  const records = await prisma.review.findMany({
    where: { helperId: helper.userId, deletedAt: null, hiddenAt: null },
    select: publicReviewSelect,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
    take: input.limit + 1,
  })
  const hasMore = records.length > input.limit
  const reviews = hasMore ? records.slice(0, input.limit) : records
  const serializedReviews = await Promise.all(
    reviews.map(async (review) => serializeReview(review, await loadReply(prisma, review.id))),
  )
  return {
    reviews: serializedReviews,
    nextCursor: hasMore ? (reviews.at(-1)?.id ?? null) : null,
  }
}

export async function updateReview(
  reviewId: string,
  familyId: string,
  input: UpdateReviewInput,
): Promise<PublicReview> {
  return prisma.$transaction(async (transaction) => {
    const review = await transaction.review.findFirst({
      where: { id: reviewId, familyId },
      select: { id: true, helperId: true },
    })
    if (!review) throw new AppError('Review not found.', 404, 'REVIEW_NOT_FOUND')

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
    await refreshHelperRating(transaction, review.helperId)
    return serializeReview(updated, await loadReply(transaction, updated.id))
  })
}

export async function replyToReview(
  reviewId: string,
  helperId: string,
  input: ReviewReplyInput,
): Promise<PublicReview> {
  return prisma.$transaction(async (transaction) => {
    const review = await transaction.review.findFirst({
      where: { id: reviewId, helperId },
      select: { id: true, familyId: true },
    })
    if (!review) throw new AppError('Review not found.', 404, 'REVIEW_NOT_FOUND')

    await transaction.$executeRaw`
      UPDATE "Review"
      SET "helperReply" = ${input.reply}, "repliedAt" = ${new Date()}, "updatedAt" = ${new Date()}
      WHERE "id" = ${reviewId}
    `
    const updated = await transaction.review.findUniqueOrThrow({
      where: { id: reviewId },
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
    return serializeReview(updated, await loadReply(transaction, updated.id))
  })
}

export async function deleteReview(reviewId: string, familyId: string): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const review = await transaction.review.findFirst({
      where: { id: reviewId, familyId },
      select: { id: true, helperId: true },
    })
    if (!review) throw new AppError('Review not found.', 404, 'REVIEW_NOT_FOUND')

    await transaction.review.update({ where: { id: reviewId }, data: { deletedAt: new Date() } })
    await refreshHelperRating(transaction, review.helperId)
  })
}

// Legacy module retained for compatibility; review.controller.ts uses the secure workflow module.
