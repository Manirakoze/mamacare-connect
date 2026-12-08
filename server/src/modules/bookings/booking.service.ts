import { Prisma } from '@prisma/client'
import type { BookingStatus, NotificationType, UserRole } from '@prisma/client'
import type { DayOfWeek } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import type { CreateBookingInput } from './booking.schemas.js'
import { getNextBookingStatus, type BookingAction } from './booking.transitions.js'

const bookingSelect = {
  id: true, status: true, paymentStatus: true, startsAt: true, endsAt: true, durationMinutes: true,
  hourlyRate: true, subtotal: true, addressLine1: true, addressLine2: true, city: true, postalCode: true,
  notes: true, cancellationReason: true, createdAt: true,
  service: { select: { id: true, slug: true, name: true } },
  family: { select: { id: true, firstName: true, lastName: true } },
  helper: { select: { id: true, firstName: true, lastName: true, profilePhotoUrl: true } },
  statusHistory: { select: { id: true, fromStatus: true, toStatus: true, reason: true, createdAt: true }, orderBy: { createdAt: 'asc' as const } },
} as const

export async function createBooking(familyUserId: string, input: CreateBookingInput) {
  const startsAt = combineLocalDateTime(input.date, input.startTime)
  const endsAt = new Date(startsAt.getTime() + input.durationMinutes * 60_000)
  if (startsAt <= new Date()) throw new AppError('Booking time must be in the future.', 409, 'BOOKING_IN_PAST')

  try {
    const booking = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${input.helperId}))`
      const [family, helper] = await Promise.all([
        tx.familyProfile.findUnique({ where: { userId: familyUserId } }),
        tx.helperProfile.findFirst({
          where: { id: input.helperId, approvalStatus: 'APPROVED', user: { status: 'ACTIVE' } },
          include: { services: { where: { service: { slug: input.serviceSlug, active: true } }, include: { service: true } }, user: true },
        }),
      ])
      if (!family) throw new AppError('Family profile not found.', 404, 'FAMILY_PROFILE_NOT_FOUND')
      if (!helper) throw new AppError('Approved helper not found.', 404, 'HELPER_NOT_FOUND')
      const offeredService = helper.services[0]
      if (!offeredService) throw new AppError('The helper does not offer this service.', 409, 'SERVICE_NOT_OFFERED')
      assertSameDay(startsAt, endsAt)

      const availability = await tx.availability.findMany({
        where: { helperId: helper.id, dayOfWeek: getDayOfWeek(startsAt.getUTCDay()), isActive: true },
      })
      const startMinutes = startsAt.getUTCHours() * 60 + startsAt.getUTCMinutes()
      const endMinutes = endsAt.getUTCHours() * 60 + endsAt.getUTCMinutes()
      if (!availability.some((window) => toMinutes(window.startTime) <= startMinutes && toMinutes(window.endTime) >= endMinutes)) {
        throw new AppError('The requested time is outside the helper availability.', 409, 'HELPER_UNAVAILABLE')
      }

      const overlap = await tx.booking.findFirst({
        where: {
          helperProfileId: helper.id,
          status: { in: ['ACCEPTED', 'IN_PROGRESS'] },
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
        select: { id: true },
      })
      if (overlap) throw new AppError('The helper already has an accepted booking during this time.', 409, 'BOOKING_OVERLAP')

      const hourlyRate = offeredService.customHourlyRate ?? helper.hourlyRate
      if (!hourlyRate) {
        throw new AppError('No hourly rate is configured for this service.', 409, 'RATE_NOT_CONFIGURED')
      }
      const subtotal = hourlyRate.mul(input.durationMinutes).div(60).toDecimalPlaces(2)
      const created = await tx.booking.create({
        data: {
          familyProfileId: family.id, helperProfileId: helper.id, serviceId: offeredService.serviceId,
          startsAt, endsAt, durationMinutes: input.durationMinutes, hourlyRate, subtotal,
          addressLine1: input.addressLine1, ...(input.addressLine2 ? { addressLine2: input.addressLine2 } : {}),
          city: input.city, postalCode: input.postalCode, ...(input.notes ? { notes: input.notes } : {}),
          statusHistory: { create: { toStatus: 'PENDING', actorUserId: familyUserId } },
        },
        select: bookingSelect,
      })
      await tx.notification.create({
        data: notificationData(helper.userId, created.id, 'BOOKING_REQUESTED', 'New booking request', `A family requested ${offeredService.service.name}.`),
      })
      return created
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    return serializeBooking(booking)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
      throw new AppError('The helper schedule changed. Please retry.', 409, 'BOOKING_CONFLICT')
    }
    throw error
  }
}

export async function listBookings(userId: string, role: UserRole, page: number, pageSize: number, status?: BookingStatus) {
  const profile = role === 'FAMILY'
    ? await prisma.familyProfile.findUnique({ where: { userId }, select: { id: true } })
    : await prisma.helperProfile.findUnique({ where: { userId }, select: { id: true } })
  if (!profile) throw new AppError('Profile not found.', 404, 'PROFILE_NOT_FOUND')
  const where: Prisma.BookingWhereInput = { ...(role === 'FAMILY' ? { familyProfileId: profile.id } : { helperProfileId: profile.id }), ...(status ? { status } : {}) }
  const [items, total] = await prisma.$transaction([
    prisma.booking.findMany({ where, select: bookingSelect, orderBy: [{ startsAt: 'asc' }], skip: (page - 1) * pageSize, take: pageSize }),
    prisma.booking.count({ where }),
  ])
  return {
    items: items.map((booking) => serializeBookingForParticipant(booking, role)),
    pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  }
}

export async function transitionBooking(bookingId: string, userId: string, role: UserRole, action: BookingAction, reason?: string) {
  if (action === 'CANCEL' && !reason?.trim()) {
    throw new AppError('A cancellation reason is required.', 400, 'CANCELLATION_REASON_REQUIRED')
  }

  const booking = await prisma.$transaction(async (tx) => {
    const current = await tx.booking.findUnique({ where: { id: bookingId }, include: { family: { select: { userId: true } }, helper: { select: { userId: true } }, service: { select: { name: true } } } })
    if (!current) throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND')
    if (action === 'ACCEPT') {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${current.helperProfileId}))`
      const overlap = await tx.booking.findFirst({
        where: {
          helperProfileId: current.helperProfileId,
          id: { not: current.id },
          status: { in: ['ACCEPTED', 'IN_PROGRESS'] },
          startsAt: { lt: current.endsAt },
          endsAt: { gt: current.startsAt },
        },
        select: { id: true },
      })
      if (overlap) {
        throw new AppError('The helper already has an accepted booking during this time.', 409, 'BOOKING_OVERLAP')
      }
    }
    const nextStatus = getNextBookingStatus(action, {
      status: current.status, role, startsAt: current.startsAt,
      isFamily: current.family.userId === userId, isHelper: current.helper.userId === userId,
    })
    const recipientUserId = current.family.userId === userId ? current.helper.userId : current.family.userId
    const updated = await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: nextStatus,
        ...(nextStatus === 'CANCELLED' ? { cancelledAt: new Date(), ...(reason ? { cancellationReason: reason } : {}) } : {}),
        ...(nextStatus === 'ACCEPTED' ? { paymentStatus: 'READY' } : {}),
        ...(nextStatus === 'COMPLETED' ? { paymentStatus: 'MOCK_PAID' } : {}),
        statusHistory: { create: { fromStatus: current.status, toStatus: nextStatus, actorUserId: userId, ...(reason ? { reason } : {}) } },
      },
      select: bookingSelect,
    })
    await tx.notification.create({ data: notificationForTransition(recipientUserId, bookingId, nextStatus, current.service.name) })
    return updated
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
  return serializeBooking(booking)
}

export async function listNotifications(userId: string) {
  return prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 })
}

function notificationForTransition(userId: string, bookingId: string, status: BookingStatus, serviceName: string) {
  const type: Record<Exclude<BookingStatus, 'PENDING'>, NotificationType> = {
    ACCEPTED: 'BOOKING_ACCEPTED', DECLINED: 'BOOKING_DECLINED', IN_PROGRESS: 'BOOKING_STARTED', COMPLETED: 'BOOKING_COMPLETED', CANCELLED: 'BOOKING_CANCELLED',
  }
  return notificationData(userId, bookingId, type[status as keyof typeof type], `Booking ${status.toLowerCase().replace('_', ' ')}`, `${serviceName} booking status is now ${status.toLowerCase().replace('_', ' ')}.`)
}

function notificationData(userId: string, bookingId: string, type: NotificationType, title: string, message: string) {
  return { userId, bookingId, type, title, message }
}

function combineLocalDateTime(date: string, time: string): Date {
  const result = new Date(`${date}T${time}:00.000Z`)
  if (Number.isNaN(result.getTime())) throw new AppError('Invalid booking date or time.', 400, 'INVALID_BOOKING_TIME')
  return result
}

function assertSameDay(startsAt: Date, endsAt: Date): void {
  if (endsAt.getUTCDate() !== startsAt.getUTCDate()) throw new AppError('Bookings must start and end on the same day.', 400, 'INVALID_BOOKING_DURATION')
}

function toMinutes(time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function getDayOfWeek(day: number): DayOfWeek {
  const days: DayOfWeek[] = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
  const value = days[day]
  if (!value) throw new AppError('Invalid booking weekday.', 400, 'INVALID_BOOKING_TIME')
  return value
}

function serializeBooking<T extends { hourlyRate: Prisma.Decimal; subtotal: Prisma.Decimal }>(booking: T) {
  return { ...booking, hourlyRate: booking.hourlyRate.toNumber(), subtotal: booking.subtotal.toNumber() }
}

function serializeBookingForParticipant<T extends { status: BookingStatus; hourlyRate: Prisma.Decimal; subtotal: Prisma.Decimal }>(booking: T, role: UserRole) {
  const serialized = serializeBooking(booking)
  if (role === 'HELPER' && booking.status === 'PENDING') {
    return {
      ...serialized,
      addressLine1: null,
      addressLine2: null,
      postalCode: null,
    }
  }
  return serialized
}
