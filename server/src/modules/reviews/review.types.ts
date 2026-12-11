export type RatingDistribution = Record<1 | 2 | 3 | 4 | 5, number>

export type ReviewSummary = {
  averageRating: number
  totalVisibleReviews: number
  ratingDistribution: RatingDistribution
}

export type PublicReview = {
  id: string
  rating: number
  communicationRating: number | null
  punctualityRating: number | null
  serviceQualityRating: number | null
  comment: string | null
  helperReply: string | null
  repliedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export type ReviewPage = {
  reviews: PublicReview[]
  nextCursor: string | null
}
