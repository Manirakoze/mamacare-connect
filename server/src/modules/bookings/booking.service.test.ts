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
      helperId: 'helper-1', serviceSlug: 'laundry', date: '2000-01-01', startTime: '09:00',
      durationMinutes: 60, addressLine1: '12 Garden Street', city: 'Toronto', postalCode: 'M5V 1A1',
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
      addressLine1: '12 Garden Street', addressLine2: null, city: 'Toronto', postalCode: 'M5V1A1',
    }], 1] as never)

    const result = await listBookings('helper-user', 'HELPER', 1, 20)

    expect(result.items[0]).toMatchObject({ addressLine1: null, addressLine2: null, postalCode: null })
  })

  it('preserves family-owned pending address access', async () => {
    vi.mocked(prisma.familyProfile.findUnique).mockResolvedValueOnce({ id: 'family-profile' } as never)
    vi.mocked(prisma.booking.findMany).mockReturnValue({ query: true } as never)
    vi.mocked(prisma.booking.count).mockReturnValue({ query: true } as never)
    vi.mocked(prisma.$transaction).mockResolvedValueOnce([[{
      id: 'booking-1', status: 'PENDING', hourlyRate: new Prisma.Decimal(25), subtotal: new Prisma.Decimal(25),
      addressLine1: '12 Garden Street', addressLine2: null, city: 'Toronto', postalCode: 'M5V1A1',
    }], 1] as never)

    const result = await listBookings('family-user', 'FAMILY', 1, 20)

    expect(result.items[0]).toMatchObject({ addressLine1: '12 Garden Street', postalCode: 'M5V1A1' })
  })
})
