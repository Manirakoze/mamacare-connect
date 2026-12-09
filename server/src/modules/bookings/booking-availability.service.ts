import type { DayOfWeek } from '@prisma/client'
import { Prisma } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { env } from '../../lib/env.js'

export interface ZonedScheduleParts {
  dayOfWeek: DayOfWeek
  minutes: number
  dateKey: string
}

export function getScheduleParts(value: Date): ZonedScheduleParts {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: env.BOOKING_TIME_ZONE,
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(value)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? ''
  const weekday = part('weekday').toUpperCase() as DayOfWeek
  if (!['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY'].includes(weekday)) {
    throw new AppError('Invalid booking weekday.', 400, 'INVALID_BOOKING_TIME')
  }
  return {
    dayOfWeek: weekday,
    minutes: Number(part('hour')) * 60 + Number(part('minute')),
    dateKey: `${part('year')}-${part('month')}-${part('day')}`,
  }
}

export function assertSameDay(startsAt: Date, endsAt: Date): void {
  if (getScheduleParts(startsAt).dateKey !== getScheduleParts(endsAt).dateKey) {
    throw new AppError('Bookings must start and end on the same day.', 400, 'INVALID_BOOKING_DURATION')
  }
}

export function getDayOfWeek(day: number): DayOfWeek {
  const days: DayOfWeek[] = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
  const value = days[day]
  if (!value) throw new AppError('Invalid booking weekday.', 400, 'INVALID_BOOKING_TIME')
  return value
}

export function toMinutes(time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export async function assertNoBookingConflict(
  transaction: Prisma.TransactionClient,
  helperId: string,
  requestedStart: Date,
  requestedEnd: Date,
  excludeBookingId?: string,
): Promise<void> {
  const conflict = await transaction.booking.findFirst({
    where: {
      helperId,
      ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
      status: { in: ['ACCEPTED', 'IN_PROGRESS'] },
      startDateTime: { lt: requestedEnd },
      endDateTime: { gt: requestedStart },
    },
    select: { id: true },
  })
  if (conflict) {
    throw new AppError('The helper already has an accepted booking during this time.', 409, 'BOOKING_OVERLAP')
  }
}
