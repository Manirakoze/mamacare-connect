export type Review = {
  id: string
  rating: number
  communicationRating: number | null
  punctualityRating: number | null
  serviceQualityRating: number | null
  comment: string | null
  helperReply: string | null
  repliedAt: string | null
  createdAt: string
  updatedAt: string
}

export type ReviewSummary = {
  averageRating: number
  totalVisibleReviews: number
  ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number>
}

export type ReviewPage = {
  reviews: Review[]
  nextCursor: string | null
  reviewSummary: ReviewSummary
}
