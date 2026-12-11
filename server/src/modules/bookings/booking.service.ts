import type { BookingStatus, NotificationType, UserRole } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import type { BookingListInput } from './booking.types.js'
import { canTransition, type BookingAction } from './booking.transitions.js'
import { prisma } from '../../lib/prisma.js'
import { env } from '../../lib/env.js'
import type { CreateBookingInput } from './booking.schemas.js'
import { assertNoBookingConflict, assertSameDay, getScheduleParts, toMinutes } from './booking-availability.service.js'
import { calculateBookingPrice } from './booking-pricing.service.js'
import { resolveBookingTransition } from './booking-transition.service.js'
import { Prisma } from '@prisma/client'
import { createNotification } from '../notifications/notification.service.js'

const bookingSelect = {
  id: true, status: true, paymentStatus: true, startDateTime: true, endDateTime: true, durationMinutes: true,
  hourlyRate: true, subtotal: true, platformFee: true, total: true, serviceAddress: true, city: true, postalCode: true,
  specialInstructions: true, cancellationReason: true, completedAt: true, createdAt: true,
  service: { select: { id: true, slug: true, name: true } },
  family: { select: { id: true, firstName: true, lastName: true } },
  helper: { select: { id: true, firstName: true, lastName: true } },
  statusHistory: { select: { id: true, fromStatus: true, toStatus: true, reason: true, createdAt: true }, orderBy: { createdAt: 'asc' as const } },
} as const

const MINIMUM_BOOKING_NOTICE_MS = env.BOOKING_MINIMUM_NOTICE_HOURS * 60 * 60 * 1000
const MAXIMUM_ADVANCE_BOOKING_MS = env.BOOKING_MAX_ADVANCE_DAYS * 24 * 60 * 60 * 1000
const MINIMUM_DURATION_MINUTES = env.BOOKING_MIN_DURATION_MINUTES
const MAXIMUM_DURATION_MINUTES = env.BOOKING_MAX_DURATION_MINUTES
const BOOKING_INTERVAL_MINUTES = 30

export async function createBooking(familyUserId: string, input: CreateBookingInput) {
  const now = new Date()
  const startsAt = input.startDateTime
    ? new Date(input.startDateTime)
    : combineLocalDateTime(input.date!, input.startTime!)
  const endsAt = input.endDateTime
    ? new Date(input.endDateTime)
    : new Date(startsAt.getTime() + input.durationMinutes * 60_000)
  const scheduleStart = getScheduleParts(startsAt)
  const scheduleEnd = getScheduleParts(endsAt)
  if (input.endDateTime && endsAt.getTime() - startsAt.getTime() !== input.durationMinutes * 60_000) {
    throw new AppError('The date-time range must match durationMinutes.', 409, 'BOOKING_DURATION_MISMATCH')
  }
  if (scheduleStart.minutes % BOOKING_INTERVAL_MINUTES !== 0) {
    throw new AppError('Bookings must start in 30-minute intervals.', 409, 'INVALID_BOOKING_INTERVAL')
  }
  if (input.durationMinutes < MINIMUM_DURATION_MINUTES || input.durationMinutes > MAXIMUM_DURATION_MINUTES) {
    throw new AppError('Bookings must be between 2 and 12 hours.', 409, 'INVALID_BOOKING_DURATION_RANGE')
  }
  if (startsAt <= now) {
    throw new AppError('Booking time must be in the future.', 409, 'BOOKING_IN_PAST')
  }
  if (startsAt.getTime() - now.getTime() < MINIMUM_BOOKING_NOTICE_MS) {
    throw new AppError('Bookings require at least 4 hours of notice.', 409, 'BOOKING_NOTICE_REQUIRED')
  }
  if (startsAt.getTime() - now.getTime() > MAXIMUM_ADVANCE_BOOKING_MS) {
    throw new AppError('Bookings cannot be scheduled more than 90 days in advance.', 409, 'BOOKING_TOO_FAR_AHEAD')
  }

  try {
    const booking = await prisma.$transaction(async (tx) => {
      const [family, helper] = await Promise.all([
        tx.familyProfile.findUnique({ where: { userId: familyUserId }, include: { user: { select: { id: true, status: true } } } }),
        tx.helperProfile.findFirst({
          where: { id: input.helperId, isApproved: true, approvalStatus: 'APPROVED', user: { status: 'ACTIVE' } },
          include: { services: { where: { service: { slug: input.serviceSlug, isActive: true } }, include: { service: true } }, user: true },
        }),
      ])
      if (!family || family.user.status !== 'ACTIVE') throw new AppError('Active family profile not found.', 404, 'FAMILY_PROFILE_NOT_FOUND')
      if (!helper) throw new AppError('Approved helper not found.', 404, 'HELPER_NOT_FOUND')
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${helper.userId}))`
      const offeredService = helper.services[0]
      if (!offeredService) throw new AppError('The helper does not offer this service.', 409, 'SERVICE_NOT_OFFERED')
      assertSameDay(startsAt, endsAt)

      const availability = await tx.availability.findMany({
        where: { helperId: helper.id, dayOfWeek: scheduleStart.dayOfWeek, isActive: true },
      })
      const startMinutes = scheduleStart.minutes
      const endMinutes = scheduleEnd.minutes
      if (!availability.some((window) => toMinutes(window.startTime) <= startMinutes && toMinutes(window.endTime) >= endMinutes)) {
        throw new AppError('The requested time is outside the helper availability.', 409, 'HELPER_UNAVAILABLE')
      }

      await assertNoBookingConflict(tx, helper.userId, startsAt, endsAt)

      const hourlyRate = offeredService.customHourlyRate ?? helper.hourlyRate
      if (!hourlyRate) {
        throw new AppError('No hourly rate is configured for this service.', 409, 'RATE_NOT_CONFIGURED')
      }
      const { subtotal, platformFee, total } = calculateBookingPrice({ hourlyRate, durationMinutes: input.durationMinutes })
      const created = await tx.booking.create({
        data: {
          familyId: family.userId, helperId: helper.userId, serviceId: offeredService.serviceId,
          startDateTime: startsAt, endDateTime: endsAt, durationMinutes: input.durationMinutes,
          hourlyRate, subtotal, platformFee, total,
          serviceAddress: [input.addressLine1, input.addressLine2].filter(Boolean).join(', '),
          city: input.city,
          ...(input.postalCode ? { postalCode: input.postalCode } : {}),
          ...(input.notes ? { specialInstructions: input.notes } : {}),
          statusHistory: { create: { toStatus: 'PENDING', actorId: familyUserId, actorRole: 'FAMILY' } },
        },
        select: bookingSelect,
      })
      await createNotification(
        notificationData(
          helper.userId,
          created.id,
          'BOOKING_REQUESTED',
          'New booking request',
          `A family requested ${offeredService.service.name}.`,
        ),
        tx,
      )
      return created
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    return serializeBooking(booking)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
      throw new AppError('This booking changed in another session. Refresh and try again.', 409, 'BOOKING_STATE_STALE')
    }
    throw error
  }
}

export async function listBookings(userId: string, role: UserRole, input: BookingListInput) {
  const profile = role === 'FAMILY'
    ? await prisma.familyProfile.findUnique({ where: { userId }, select: { id: true } })
    : await prisma.helperProfile.findUnique({ where: { userId }, select: { id: true } })
  if (!profile) throw new AppError('Profile not found.', 404, 'PROFILE_NOT_FOUND')
  const now = new Date()
  const where: Prisma.BookingWhereInput = {
    ...(role === 'FAMILY' ? { familyId: userId } : { helperId: userId }),
    ...(input.status ? { status: input.status } : {}),
    ...(input.upcoming ? { startDateTime: { gte: now } } : {}),
    ...(input.past ? { startDateTime: { lt: now } } : {}),
  }
  const [items, total] = await prisma.$transaction([
    prisma.booking.findMany({
      where,
      select: bookingSelect,
      orderBy: { startDateTime: input.past ? 'desc' : 'asc' },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
    }),
    prisma.booking.count({ where }),
  ])
  return {
    items: items.map((booking) => serializeBookingForParticipant(booking, role)),
    pagination: { page: input.page, pageSize: input.pageSize, total, totalPages: Math.max(1, Math.ceil(total / input.pageSize)) },
  }
}

export async function transitionBooking(bookingId: string, userId: string, role: UserRole, action: BookingAction, reason?: string) {
  if (action === 'CANCEL' && !reason?.trim()) {
    throw new AppError('A cancellation reason is required.', 400, 'CANCELLATION_REASON_REQUIRED')
  }

  try {
    const booking = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id" = ${bookingId} FOR UPDATE`
      const current = await tx.booking.findUnique({ where: { id: bookingId }, include: { family: { select: { id: true } }, helper: { select: { id: true } }, service: { select: { name: true } } } })
      if (!current) throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND')
      if (action === 'ACCEPT') {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${current.helperId}))`
        await assertNoBookingConflict(tx, current.helperId, current.startDateTime, current.endDateTime, current.id)
      }
      const nextStatus = resolveBookingTransition(action, {
        status: current.status,
        role,
        startsAt: current.startDateTime,
        actorId: userId,
        familyId: current.family.id,
        helperId: current.helper.id,
      }, reason)
      const recipientUserId = current.family.id === userId ? current.helper.id : current.family.id
      const updated = await tx.booking.update({
        where: { id: bookingId },
        data: {
          status: nextStatus,
          ...(nextStatus === 'CANCELLED' ? { cancelledAt: new Date(), ...(reason ? { cancellationReason: reason } : {}) } : {}),
          ...(nextStatus === 'ACCEPTED' ? { paymentStatus: 'PENDING' } : {}),
          ...(nextStatus === 'COMPLETED' ? { paymentStatus: 'PAID' } : {}),
          ...(nextStatus === 'COMPLETED' ? { completedAt: new Date() } : {}),
          statusHistory: { create: { fromStatus: current.status, toStatus: nextStatus, actorId: userId, actorRole: role, ...(reason ? { reason } : {}) } },
        },
        select: bookingSelect,
      })
      await createNotification(
        notificationForTransition(
          recipientUserId,
          bookingId,
          nextStatus,
          current.service.name,
        ),
        tx,
      )
      return updated
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    return serializeBooking(booking)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
      throw new AppError('This booking changed in another session. Refresh and try again.', 409, 'BOOKING_STATE_STALE')
    }
    throw error
  }
}

export async function listNotifications(userId: string) {
  return prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 })
}

export async function getBooking(bookingId: string, userId: string, role: UserRole) {
  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      ...(role === 'FAMILY' ? { familyId: userId } : { helperId: userId }),
    },
    select: bookingSelect,
  })
  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND')
  }
  return serializeBookingForParticipant(booking, role)
}

export async function listAdminBookings(input: BookingListInput) {
  const now = new Date()
  const where: Prisma.BookingWhereInput = {
    ...(input.status ? { status: input.status } : {}),
    ...(input.upcoming ? { startDateTime: { gte: now } } : {}),
    ...(input.past ? { startDateTime: { lt: now } } : {}),
  }
  const [items, total] = await prisma.$transaction([
    prisma.booking.findMany({
      where,
      select: bookingSelect,
      orderBy: { startDateTime: input.past ? 'desc' : 'asc' },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
    }),
    prisma.booking.count({ where }),
  ])
  return {
    items: items.map(serializeBooking),
    pagination: { page: input.page, pageSize: input.pageSize, total, totalPages: Math.max(1, Math.ceil(total / input.pageSize)) },
  }
}

export async function getAdminBooking(bookingId: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, select: bookingSelect })
  if (!booking) throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND')
  return serializeBooking(booking)
}

export async function transitionAdminBooking(
  bookingId: string,
  adminId: string,
  targetStatus: 'CANCELLED' | 'DISPUTED',
  reason: string,
) {
  return prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT "id" FROM "Booking" WHERE "id" = ${bookingId} FOR UPDATE`
    const current = await transaction.booking.findUnique({
      where: { id: bookingId },
      select: { id: true, status: true, familyId: true, helperId: true },
    })
    if (!current) throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND')
    const adminMayCancelInProgress = targetStatus === 'CANCELLED' && current.status === 'IN_PROGRESS'
    if (!adminMayCancelInProgress && !canTransition(current.status, targetStatus)) {
      throw new AppError(`Cannot transition a ${current.status.toLowerCase()} booking to ${targetStatus.toLowerCase()}.`, 409, 'INVALID_STATUS_TRANSITION')
    }

    const booking = await transaction.booking.update({
      where: { id: bookingId },
      data: {
        status: targetStatus,
        cancellationReason: reason,
        ...(targetStatus === 'CANCELLED' ? { cancelledAt: new Date() } : {}),
        statusHistory: {
          create: {
            fromStatus: current.status,
            toStatus: targetStatus,
            actorId: adminId,
            actorRole: 'ADMIN',
            reason,
          },
        },
      },
      select: bookingSelect,
    })

    await Promise.all(
      [current.familyId, current.helperId].map((userId) =>
        createNotification(
          {
            userId,
            type: targetStatus === 'CANCELLED' ? 'BOOKING_CANCELLED' : 'DISPUTE_UPDATED',
            title: targetStatus === 'CANCELLED' ? 'Booking cancelled' : 'Booking disputed',
            message: reason,
            link: `/bookings/${bookingId}`,
          },
          transaction,
        ),
      ),
    )
    return serializeBooking(booking)
  })
}

function notificationForTransition(userId: string, bookingId: string, status: BookingStatus, serviceName: string) {
  const type: Partial<Record<Exclude<BookingStatus, 'PENDING'>, NotificationType>> = {
    ACCEPTED: 'BOOKING_ACCEPTED', DECLINED: 'BOOKING_DECLINED', IN_PROGRESS: 'BOOKING_STARTED', COMPLETED: 'BOOKING_COMPLETED', CANCELLED: 'BOOKING_CANCELLED',
  }
  const notificationType = status === 'PENDING' ? undefined : type[status]
  if (!notificationType) {
    throw new AppError('No notification is defined for this booking state.', 500, 'BOOKING_NOTIFICATION_UNDEFINED')
  }
  return notificationData(userId, bookingId, notificationType, `Booking ${status.toLowerCase().replace('_', ' ')}`, `${serviceName} booking status is now ${status.toLowerCase().replace('_', ' ')}.`)
}

function notificationData(userId: string, bookingId: string, type: NotificationType, title: string, message: string) {
  return { userId, type, title, message, link: `/bookings/${bookingId}` }
}

function combineLocalDateTime(date: string, time: string): Date {
  const result = new Date(`${date}T${time}:00.000Z`)
  if (Number.isNaN(result.getTime())) throw new AppError('Invalid booking date or time.', 400, 'INVALID_BOOKING_TIME')
  return result
}

function serializeBooking<T extends { hourlyRate: Prisma.Decimal; subtotal: Prisma.Decimal; platformFee: Prisma.Decimal; total: Prisma.Decimal; startDateTime: Date; endDateTime: Date; serviceAddress: string; specialInstructions: string | null } & { review?: ({ deletedAt: Date | null } & Record<string, unknown>) | null }>(booking: T) {
  const review = booking.review && !booking.review.deletedAt ? { ...booking.review, deletedAt: undefined } : null
  return {
    ...booking,
    ...(booking.review !== undefined ? { review } : {}),
    startsAt: booking.startDateTime,
    endsAt: booking.endDateTime,
    addressLine1: booking.serviceAddress,
    addressLine2: null,
    notes: booking.specialInstructions,
    hourlyRate: booking.hourlyRate.toNumber(),
    subtotal: booking.subtotal.toNumber(),
    platformFee: booking.platformFee.toNumber(),
    total: booking.total.toNumber(),
  }
}

function serializeBookingForParticipant<T extends Parameters<typeof serializeBooking>[0] & { status: BookingStatus; statusHistory?: Array<{ toStatus: BookingStatus }> }>(booking: T, role: UserRole) {
  const serialized = serializeBooking(booking)
  const wasAccepted = ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status) ||
    (booking.statusHistory?.some((history) => history.toStatus === 'ACCEPTED') ?? false)
  if (role === 'HELPER' && !wasAccepted) {
    return {
      ...serialized,
      addressLine1: null,
      addressLine2: null,
      postalCode: null,
    }
  }
  return serialized
}
