import { Prisma } from '@prisma/client'
import { env } from '../../lib/env.js'

export interface BookingPriceInput {
  hourlyRate: Prisma.Decimal
  durationMinutes: number
}

export function calculateBookingPrice({ hourlyRate, durationMinutes }: BookingPriceInput) {
  const hourlyRateCents = Math.round(hourlyRate.mul(100).toNumber())
  const subtotalCents = Math.round(hourlyRateCents * (durationMinutes / 60))
  const platformFeeCents = Math.round(subtotalCents * env.BOOKING_PLATFORM_FEE_RATE)
  const totalCents = subtotalCents + platformFeeCents
  return {
    subtotal: new Prisma.Decimal(subtotalCents).div(100),
    platformFee: new Prisma.Decimal(platformFeeCents).div(100),
    total: new Prisma.Decimal(totalCents).div(100),
  }
}
