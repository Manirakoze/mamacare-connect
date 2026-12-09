import { describe, expect, it, vi } from 'vitest'
import { prisma } from '../../lib/prisma.js'
import { Prisma } from '@prisma/client'
import { createBooking, listBookings, transitionBooking } from './booking.service.js'

vi.mock('../../lib/prisma.js', () => ({
  prisma: {
    familyProfile: { findUnique: vi.fn() },
    helperProfile: { findUnique: vi.fn() },
    booking: { findMany: vi.fn(), count: vi.fn() },
    $transaction: vi.fn(),
  },
}))

describe('booking service policies', () => {
  it('rejects booking requests in the past before database access', async () => {
    await expect(createBooking('family-user', {
      helperId: 'helper-1', serviceSlug: 'laundry', startDateTime: '2000-01-01T09:00:00.000Z', endDateTime: '2000-01-01T11:00:00.000Z',
      durationMinutes: 120, addressLine1: '12 Garden Street', city: 'Toronto', postalCode: 'M5V 1A1',
    })).rejects.toMatchObject({ code: 'BOOKING_IN_PAST', statusCode: 409 })
  })

  it('requires a cancellation audit reason', async () => {
    await expect(transitionBooking('booking-1', 'family-user', 'FAMILY', 'CANCEL')).rejects.toMatchObject({
      code: 'CANCELLATION_REASON_REQUIRED', statusCode: 400,
    })
  })

  it('redacts family address from pending helper booking lists', async () => {
    vi.mocked(prisma.helperProfile.findUnique).mockResolvedValueOnce({ id: 'helper-profile' } as never)
    vi.mocked(prisma.booking.findMany).mockReturnValue({ query: true } as never)
    vi.mocked(prisma.booking.count).mockReturnValue({ query: true } as never)
    vi.mocked(prisma.$transaction).mockResolvedValueOnce([[{
      id: 'booking-1', status: 'PENDING', hourlyRate: new Prisma.Decimal(25), subtotal: new Prisma.Decimal(25),
      platformFee: new Prisma.Decimal(0), total: new Prisma.Decimal(25),
      startDateTime: new Date(), endDateTime: new Date(), serviceAddress: '12 Garden Street',
      specialInstructions: null, addressLine1: '12 Garden Street', addressLine2: null, city: 'Toronto', postalCode: 'M5V1A1',
      statusHistory: [{ toStatus: 'PENDING' }],
    }], 1] as never)

    const result = await listBookings('helper-user', 'HELPER', { page: 1, pageSize: 20 })

    expect(result.items[0]).toMatchObject({ addressLine1: null, addressLine2: null, postalCode: null })
  })

  it('preserves family-owned pending address access', async () => {
    vi.mocked(prisma.familyProfile.findUnique).mockResolvedValueOnce({ id: 'family-profile' } as never)
    vi.mocked(prisma.booking.findMany).mockReturnValue({ query: true } as never)
    vi.mocked(prisma.booking.count).mockReturnValue({ query: true } as never)
    vi.mocked(prisma.$transaction).mockResolvedValueOnce([[{
      id: 'booking-1', status: 'PENDING', hourlyRate: new Prisma.Decimal(25), subtotal: new Prisma.Decimal(25),
      platformFee: new Prisma.Decimal(0), total: new Prisma.Decimal(25),
      startDateTime: new Date(), endDateTime: new Date(), serviceAddress: '12 Garden Street',
      specialInstructions: null, addressLine1: '12 Garden Street', addressLine2: null, city: 'Toronto', postalCode: 'M5V1A1',
    }], 1] as never)

    const result = await listBookings('family-user', 'FAMILY', { page: 1, pageSize: 20 })

    expect(result.items[0]).toMatchObject({ addressLine1: '12 Garden Street', postalCode: 'M5V1A1' })
  })

  it('rejects bookings with less than four hours notice', async () => {
    const now = new Date()
    const starts = new Date(now.getTime() + 3 * 60 * 60 * 1000)
    starts.setUTCMinutes(starts.getUTCMinutes() < 30 ? 0 : 30, 0, 0)
    await expect(createBooking('family-user', {
      helperId: 'helper-1', serviceSlug: 'laundry', startDateTime: starts.toISOString(), endDateTime: new Date(starts.getTime() + 120 * 60_000).toISOString(),
      durationMinutes: 120, addressLine1: '12 Garden Street', city: 'Toronto', postalCode: 'M5V 1A1',
    })).rejects.toMatchObject({ code: 'BOOKING_NOTICE_REQUIRED', statusCode: 409 })
  })

  it('rejects bookings more than ninety days ahead', async () => {
    const starts = new Date(Date.now() + 91 * 24 * 60 * 60 * 1000)
    starts.setUTCMinutes(starts.getUTCMinutes() < 30 ? 0 : 30, 0, 0)
    await expect(createBooking('family-user', {
      helperId: 'helper-1', serviceSlug: 'laundry', startDateTime: starts.toISOString(), endDateTime: new Date(starts.getTime() + 120 * 60_000).toISOString(),
      durationMinutes: 120, addressLine1: '12 Garden Street', city: 'Toronto', postalCode: 'M5V 1A1',
    })).rejects.toMatchObject({ code: 'BOOKING_TOO_FAR_AHEAD', statusCode: 409 })
  })
})

describe('booking pricing', () => {
  it('calculates currency totals in integer cents', () => {
    const hourlyRateCents = 2800
    const durationMinutes = 180
    const subtotalCents = Math.round(hourlyRateCents * (durationMinutes / 60))
    const platformFeeCents = Math.round(subtotalCents * 0.1)
    const totalCents = subtotalCents + platformFeeCents

    expect({ subtotalCents, platformFeeCents, totalCents }).toEqual({
      subtotalCents: 8400,
      platformFeeCents: 840,
      totalCents: 9240,
    })
  })
})
