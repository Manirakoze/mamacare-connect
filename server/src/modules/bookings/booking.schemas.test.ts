import { describe, expect, it } from 'vitest'
import { bookingActionSchema, bookingListSchema, createBookingSchema } from './booking.schemas.js'

const valid = {
  helperId: 'helper-123', serviceSlug: 'meal-preparation', startDateTime: '2035-06-10T09:00:00.000Z', endDateTime: '2035-06-10T11:00:00.000Z',
  durationMinutes: 120, addressLine1: '12 Garden Street', city: 'Toronto', postalCode: 'M5V 1A1',
}

describe('booking schemas', () => {
  it('accepts a valid future booking payload', () => {
    expect(createBookingSchema.safeParse(valid).success).toBe(true)
  })

  it.each([15, 30, 60, 90, 105, 750, 780])('rejects unsupported duration %s', (durationMinutes) => {
    expect(createBookingSchema.safeParse({ ...valid, durationMinutes }).success).toBe(false)
  })

  it('rejects malformed dates, times, and missing addresses', () => {
    expect(createBookingSchema.safeParse({ ...valid, date: 'tomorrow' }).success).toBe(false)
    expect(createBookingSchema.safeParse({ ...valid, startTime: '9:00' }).success).toBe(false)
    expect(createBookingSchema.safeParse({ ...valid, addressLine1: '' }).success).toBe(false)
  })

  it('validates pagination and status filters', () => {
    expect(bookingListSchema.parse({ page: '2', pageSize: '10', status: 'ACCEPTED' })).toMatchObject({ page: 2, pageSize: 10, status: 'ACCEPTED' })
    expect(bookingListSchema.safeParse({ status: 'UNKNOWN' }).success).toBe(false)
  })

  it('validates cancellation and decline reasons', () => {
    expect(bookingActionSchema.safeParse({ reason: 'Schedule changed' }).success).toBe(true)
    expect(bookingActionSchema.safeParse({ reason: 'x' }).success).toBe(false)
  })

  it('accepts valid direct ISO date-times and rejects invalid ranges', () => {
    const direct = {
      ...valid,
      date: undefined,
      startTime: undefined,
      startDateTime: '2035-06-10T09:00:00.000Z',
      endDateTime: '2035-06-10T11:00:00.000Z',
    }
    expect(createBookingSchema.safeParse(direct).success).toBe(true)
    expect(createBookingSchema.safeParse({ ...direct, endDateTime: '2035-06-10T08:00:00.000Z' }).success).toBe(false)
  })
})
