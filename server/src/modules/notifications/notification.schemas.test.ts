import { describe, expect, it } from 'vitest'
import { createNotificationSchema, internalApplicationRouteSchema } from './notification.schemas.js'

describe('notification schemas', () => {
  it('accepts internal application links', () => {
    expect(internalApplicationRouteSchema.parse('/bookings/booking-1/messages')).toBe(
      '/bookings/booking-1/messages',
    )
  })

  it.each([
    'https://example.com/phishing',
    'http://localhost:5173/bookings',
    '//evil.example/phishing',
    'javascript:alert(1)',
    '/\\evil.example',
  ])('rejects non-internal link %s', (link) => {
    expect(() => internalApplicationRouteSchema.parse(link)).toThrow()
  })

  it('trims creation fields and rejects unknown values', () => {
    const result = createNotificationSchema.parse({
      userId: 'family-1',
      type: 'REVIEW_RECEIVED',
      title: ' Review received ',
      message: ' A helper reviewed your booking. ',
      link: '/bookings/booking-1/review',
    })

    expect(result.title).toBe('Review received')
    expect(result.message).toBe('A helper reviewed your booking.')
    expect(() => createNotificationSchema.parse({ ...result, externalUrl: 'https://example.com' })).toThrow()
  })
})
