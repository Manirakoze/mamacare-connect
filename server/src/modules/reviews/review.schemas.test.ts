import { describe, expect, it } from 'vitest'
import { createReviewSchema } from './review.schemas.js'

describe('createReviewSchema', () => {
  it('requires an overall rating from 1 to 5', () => {
    expect(createReviewSchema.safeParse({}).success).toBe(false)
    expect(createReviewSchema.safeParse({ rating: 0 }).success).toBe(false)
    expect(createReviewSchema.safeParse({ rating: 6 }).success).toBe(false)
    expect(createReviewSchema.parse({ rating: 1 })).toEqual({ rating: 1 })
    expect(createReviewSchema.parse({ rating: 5 })).toEqual({ rating: 5 })
  })

  it('validates optional category ratings from 1 to 5', () => {
    expect(
      createReviewSchema.parse({
        rating: 4,
        communicationRating: 5,
        punctualityRating: 3,
        serviceQualityRating: 4,
      }),
    ).toEqual({
      rating: 4,
      communicationRating: 5,
      punctualityRating: 3,
      serviceQualityRating: 4,
    })

    expect(createReviewSchema.safeParse({ rating: 4, communicationRating: 6 }).success).toBe(false)
    expect(createReviewSchema.safeParse({ rating: 4, punctualityRating: 0 }).success).toBe(false)
    expect(createReviewSchema.safeParse({ rating: 4, serviceQualityRating: 2.5 }).success).toBe(false)
  })

  it('trims and limits comments to 2,000 characters', () => {
    expect(createReviewSchema.parse({ rating: 5, comment: ' Great service ' })).toEqual({
      rating: 5,
      comment: 'Great service',
    })
    expect(createReviewSchema.safeParse({ rating: 5, comment: 'x'.repeat(2_000) }).success).toBe(true)
    expect(createReviewSchema.safeParse({ rating: 5, comment: 'x'.repeat(2_001) }).success).toBe(false)
  })

  it('rejects unknown client fields', () => {
    expect(createReviewSchema.safeParse({ rating: 5, familyId: 'another-user' }).success).toBe(false)
  })
})
