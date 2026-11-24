import { describe, expect, it } from 'vitest'
import { createBooking, transitionBooking } from './booking.service.js'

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
})
