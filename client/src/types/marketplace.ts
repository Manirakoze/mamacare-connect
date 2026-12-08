export interface PublicHelperService {
  id: string
  name: string
  slug: string
  hourlyRate: number
}

export interface PublicHelper {
  id: string
  firstName: string
  bio: string | null
  profilePhotoUrl: string | null
  city: string | null
  yearsOfExperience: number
  hourlyRate: number | null
  languages: string[]
  hasTransportation: boolean
  isIdentityVerified: boolean
  averageRating: number
  ratingCount: number
  verificationBadges: string[]
  services: PublicHelperService[]
}

export interface PublicAvailability {
  dayOfWeek: string
  startTime: string
  endTime: string
}

export interface HelperFilters {
  page: number
  pageSize?: number
  city?: string
  service?: string
  language?: string
  hasTransportation?: 'true' | 'false'
  minRate?: number
  maxRate?: number
  dayOfWeek?: string
  sort?: 'rating-desc' | 'rate-asc' | 'rate-desc' | 'experience-desc' | 'newest'
}

export interface HelperSearchResponse {
  success: true
  data: PublicHelper[]
  pagination: { page: number; pageSize: number; totalItems: number; totalPages: number }
}
