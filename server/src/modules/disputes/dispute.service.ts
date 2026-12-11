import type { DisputeStatus, Prisma } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import { createNotification } from '../notifications/notification.service.js'
import { disputeSubmissionPeriodDays, mayDisputeBooking } from './dispute.policy.js'
import { deferRefundProcessing } from './refund.service.js'
import type {
  AdminDisputeListInput,
  AssignDisputeInput,
  CloseDisputeInput,
  CreateDisputeInput,
  DisputeStatementInput,
  DisputeStatusInput,
  ParticipantDisputeListInput,
  ResolveDisputeInput,
} from './dispute.schemas.js'
import { canTransitionDispute } from './dispute.transitions.js'

const adminDisputeSelect = {
  id: true,
  bookingId: true,
  openedById: true,
  assignedToId: true,
  status: true,
  reason: true,
  familyStatement: true,
  helperStatement: true,
  adminNotes: true,
  resolution: true,
  resolutionNotes: true,
  resolvedAt: true,
  closedAt: true,
  createdAt: true,
  updatedAt: true,
  booking: {
    select: {
      familyId: true,
      helperId: true,
      startDateTime: true,
      endDateTime: true,
      service: { select: { id: true, name: true } },
    },
  },
  history: {
    select: {
      id: true,
      actorId: true,
      fromStatus: true,
      toStatus: true,
      note: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' as const },
  },
} satisfies Prisma.DisputeSelect

type DisputeRecord = Prisma.DisputeGetPayload<{ select: typeof adminDisputeSelect }>
type DisputeLock = {
  status: DisputeStatus
  bookingId: string
  familyId: string
  helperId: string
}

export type AdminDispute = DisputeRecord
export type AdminDisputePage = { disputes: AdminDispute[]; nextCursor: string | null }

const participantDisputeSelect = {
  id: true,
  bookingId: true,
  openedById: true,
  status: true,
  reason: true,
  familyStatement: true,
  helperStatement: true,
  resolution: true,
  resolutionNotes: true,
  resolvedAt: true,
  closedAt: true,
  createdAt: true,
  updatedAt: true,
  history: {
    select: { id: true, actorId: true, fromStatus: true, toStatus: true, note: true, createdAt: true },
    orderBy: { createdAt: 'asc' as const },
  },
} satisfies Prisma.DisputeSelect

type ParticipantDispute = Prisma.DisputeGetPayload<{ select: typeof participantDisputeSelect }>
export type ParticipantDisputePage = { disputes: ParticipantDispute[]; nextCursor: string | null }

export async function listAdminDisputes(input: AdminDisputeListInput): Promise<AdminDisputePage> {
  const where: Prisma.DisputeWhereInput = {
    ...(input.status ? { status: input.status } : {}),
    ...(input.from || input.to ? { createdAt: { ...(input.from ? { gte: input.from } : {}), ...(input.to ? { lte: input.to } : {}) } } : {}),
    ...(input.assignedToId ? { assignedToId: input.assignedToId } : {}),
  }
  if (input.cursor) {
    const cursor = await prisma.dispute.findFirst({
      where: { id: input.cursor, ...where },
      select: { id: true },
    })
    if (!cursor) throw new AppError('Dispute cursor is invalid.', 400, 'INVALID_DISPUTE_CURSOR')
  }

  const records = await prisma.dispute.findMany({
    where,
    select: adminDisputeSelect,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
    take: input.limit + 1,
  })
  const hasMore = records.length > input.limit
  const page = hasMore ? records.slice(0, input.limit) : records

  return { disputes: page, nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null }
}

export async function getAdminDispute(disputeId: string): Promise<AdminDispute> {
  const dispute = await prisma.dispute.findUnique({
    where: { id: disputeId },
    select: adminDisputeSelect,
  })
  if (!dispute) throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND')
  return dispute
}

export async function assignDispute(
  disputeId: string,
  actingAdminId: string,
  input: AssignDisputeInput,
): Promise<AdminDispute> {
  const assignedToId = input.adminId ?? actingAdminId
  return prisma.$transaction(async (transaction) => {
    if (assignedToId !== actingAdminId) {
      const assignee = await transaction.user.findUnique({
        where: { id: assignedToId },
        select: { id: true, role: true, status: true },
      })
      if (!assignee || assignee.role !== 'ADMIN' || assignee.status !== 'ACTIVE') {
        throw new AppError('Administrator assignee not found.', 400, 'INVALID_DISPUTE_ASSIGNEE')
      }
    }

    return transaction.dispute.update({
      where: { id: disputeId },
      data: { assignedToId },
      select: adminDisputeSelect,
    })
  })
}

export async function updateDisputeStatus(
  disputeId: string,
  adminId: string,
  input: DisputeStatusInput,
): Promise<AdminDispute> {
  return prisma.$transaction(async (transaction) => {
    const current = await lockDispute(transaction, disputeId)
    if (!canTransitionDispute(current.status, input.status)) {
      throw new AppError('Invalid dispute status transition.', 409, 'INVALID_DISPUTE_STATUS_TRANSITION')
    }

    const dispute = await transaction.dispute.update({
      where: { id: disputeId },
      data: {
        status: input.status,
        history: {
          create: {
            actorId: adminId,
            fromStatus: current.status,
            toStatus: input.status,
            ...(input.note ? { note: input.note } : {}),
          },
        },
      },
      select: adminDisputeSelect,
    })
    await notifyParticipants(current, disputeId, `Dispute status changed to ${input.status}.`, transaction)
    return dispute
  })
}

export async function resolveDispute(
  disputeId: string,
  adminId: string,
  input: ResolveDisputeInput,
): Promise<AdminDispute> {
  return transitionResolvedDispute(disputeId, adminId, input.resolution, input.resolutionNotes)
}

export async function closeDispute(
  disputeId: string,
  adminId: string,
  input: CloseDisputeInput,
): Promise<AdminDispute> {
  return prisma.$transaction(async (transaction) => {
    const current = await lockDispute(transaction, disputeId)
    if (!canTransitionDispute(current.status, 'CLOSED')) {
      throw new AppError('Only resolved disputes can be closed.', 409, 'INVALID_DISPUTE_STATUS_TRANSITION')
    }

    const dispute = await transaction.dispute.update({
      where: { id: disputeId },
      data: {
        status: 'CLOSED',
        closedAt: new Date(),
        history: {
          create: {
            actorId: adminId,
            fromStatus: current.status,
            toStatus: 'CLOSED',
            ...(input.note ? { note: input.note } : {}),
          },
        },
      },
      select: adminDisputeSelect,
    })
    await notifyParticipants(current, disputeId, 'Your dispute has been closed.', transaction)
    return dispute
  })
}

async function transitionResolvedDispute(
  disputeId: string,
  adminId: string,
  resolution: ResolveDisputeInput['resolution'],
  resolutionNotes: string,
): Promise<AdminDispute> {
  return prisma.$transaction(async (transaction) => {
    const current = await lockDispute(transaction, disputeId)
    if (!canTransitionDispute(current.status, 'RESOLVED')) {
      throw new AppError('Dispute cannot be resolved from its current status.', 409, 'INVALID_DISPUTE_STATUS_TRANSITION')
    }

    const dispute = await transaction.dispute.update({
      where: { id: disputeId },
      data: {
        status: 'RESOLVED',
        resolution,
        resolutionNotes,
        resolvedAt: new Date(),
        history: {
          create: {
            actorId: adminId,
            fromStatus: current.status,
            toStatus: 'RESOLVED',
            note: resolutionNotes,
          },
        },
      },
      select: adminDisputeSelect,
    })
    await deferRefundProcessing({ disputeId, resolution })
    await notifyParticipants(current, disputeId, 'Your dispute has been resolved.', transaction)
    return dispute
  })
}

async function lockDispute(
  transaction: Prisma.TransactionClient,
  disputeId: string,
): Promise<DisputeLock> {
  const [dispute] = await transaction.$queryRaw<DisputeLock[]>`
    SELECT dispute."status", dispute."bookingId", booking."familyId", booking."helperId"
    FROM "Dispute" AS dispute
    JOIN "Booking" AS booking ON booking."id" = dispute."bookingId"
    WHERE dispute."id" = ${disputeId}
    FOR UPDATE
  `
  if (!dispute) throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND')
  return dispute
}

async function notifyParticipants(
  current: DisputeLock,
  disputeId: string,
  message: string,
  transaction: Prisma.TransactionClient,
): Promise<void> {
  await Promise.all(
    [current.familyId, current.helperId].map((userId) =>
      createNotification(
        {
          userId,
          type: 'DISPUTE_UPDATED',
          title: 'Dispute update',
          message,
          link: `/bookings/${current.bookingId}`,
        },
        transaction,
      ),
    ),
  )
}

export async function createBookingDispute(
  bookingId: string,
  openedById: string,
  input: CreateDisputeInput,
): Promise<ParticipantDispute> {
  return prisma.$transaction(async (transaction) => {
    const [booking] = await transaction.$queryRaw<
      Array<{
        familyId: string
        helperId: string
        status: Parameters<typeof mayDisputeBooking>[0]
        startDateTime: Date
        endDateTime: Date
        completedAt: Date | null
      }>
    >`
      SELECT "familyId", "helperId", "status", "startDateTime", "endDateTime", "completedAt"
      FROM "Booking"
      WHERE "id" = ${bookingId}
      FOR UPDATE
    `
    if (!booking || (booking.familyId !== openedById && booking.helperId !== openedById)) {
      throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND')
    }
    if (!mayDisputeBooking(booking.status)) {
      throw new AppError('This booking is not eligible for a dispute.', 409, 'BOOKING_NOT_DISPUTABLE')
    }
    const referenceDate = booking.completedAt ?? booking.endDateTime
    if (Date.now() > referenceDate.getTime() + disputeSubmissionPeriodDays * 86_400_000) {
      throw new AppError('The dispute submission period has expired.', 409, 'DISPUTE_SUBMISSION_WINDOW_EXPIRED')
    }

    const existing = await transaction.dispute.findFirst({
      where: {
        bookingId,
        status: { in: ['OPEN', 'UNDER_REVIEW', 'AWAITING_FAMILY', 'AWAITING_HELPER'] },
      },
      select: { id: true },
    })
    if (existing) throw new AppError('This booking already has an active dispute.', 409, 'DISPUTE_ALREADY_EXISTS')

    const dispute = await transaction.dispute.create({
      data: {
        bookingId,
        openedById,
        reason: input.reason,
        history: {
          create: { actorId: openedById, toStatus: 'OPEN', note: 'Dispute opened.' },
        },
      },
      select: participantDisputeSelect,
    })
    await notifyParticipants(
      { ...booking, bookingId, status: 'OPEN' },
      dispute.id,
      'A dispute was opened for your booking.',
      transaction,
    )
    return dispute
  })
}

export async function listMyDisputes(
  userId: string,
  input: ParticipantDisputeListInput,
): Promise<ParticipantDisputePage> {
  const where: Prisma.DisputeWhereInput = {
    booking: { is: { OR: [{ familyId: userId }, { helperId: userId }] } },
  }
  if (input.cursor) {
    const cursor = await prisma.dispute.findFirst({
      where: { id: input.cursor, ...where },
      select: { id: true },
    })
    if (!cursor) throw new AppError('Dispute cursor is invalid.', 400, 'INVALID_DISPUTE_CURSOR')
  }

  const records = await prisma.dispute.findMany({
    where,
    select: participantDisputeSelect,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
    take: input.limit + 1,
  })
  const hasMore = records.length > input.limit
  const page = hasMore ? records.slice(0, input.limit) : records
  return { disputes: page, nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null }
}

export async function getParticipantDispute(
  disputeId: string,
  userId: string,
): Promise<ParticipantDispute> {
  const dispute = await prisma.dispute.findFirst({
    where: {
      id: disputeId,
      booking: { is: { OR: [{ familyId: userId }, { helperId: userId }] } },
    },
    select: participantDisputeSelect,
  })
  if (!dispute) throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND')
  return dispute
}

export async function addDisputeStatement(
  disputeId: string,
  userId: string,
  input: DisputeStatementInput,
): Promise<ParticipantDispute> {
  return prisma.$transaction(async (transaction) => {
    const [participant] = await transaction.$queryRaw<
      Array<{ familyId: string; helperId: string; status: DisputeStatus }>
    >`
      SELECT booking."familyId", booking."helperId", dispute."status"
      FROM "Dispute" AS dispute
      JOIN "Booking" AS booking ON booking."id" = dispute."bookingId"
      WHERE dispute."id" = ${disputeId}
      FOR UPDATE
    `
    if (!participant || (participant.familyId !== userId && participant.helperId !== userId)) {
      throw new AppError('Dispute not found.', 404, 'DISPUTE_NOT_FOUND')
    }
    if (participant.status === 'RESOLVED' || participant.status === 'CLOSED') {
      throw new AppError('This dispute no longer accepts statements.', 409, 'DISPUTE_CLOSED')
    }

    return transaction.dispute.update({
      where: { id: disputeId },
      data: participant.familyId === userId
        ? { familyStatement: input.statement }
        : { helperStatement: input.statement },
      select: participantDisputeSelect,
    })
  })
}

// Admin dispute operations follow participant workflows.
