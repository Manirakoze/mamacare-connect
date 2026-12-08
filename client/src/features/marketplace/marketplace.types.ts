export interface MarketplaceService {
  slug: string
  name: string
}

export interface HelperService {
  hourlyRate: number
  service: MarketplaceService
}

export interface HelperAvailability {
  dayOfWeek: DayOfWeek
  startTime: string
  endTime: string
}

export interface HelperProfile {
  id: string
  firstName: string
  biography: string | null
  profilePhotoUrl: string | null
  city: string | null
  yearsExperience: number
  languages: string[]
  hourlyRate: number | null
  hasTransportation: boolean
  averageRating: number
  services: HelperService[]
  verificationBadges: VerificationBadge[]
}

export type VerificationBadge =
  | 'IDENTITY_VERIFIED'
  | 'BACKGROUND_CHECK'
  | 'VULNERABLE_SECTOR_CHECK'
  | 'FIRST_AID'

export interface HelperFilters {
  city?: string
  service?: string
  dayOfWeek?: DayOfWeek
  language?: string
  minRate?: number
  maxRate?: number
  transportation?: 'true' | 'false'
  hasTransportation?: 'true' | 'false'
  minRating?: number
  sort?: 'rating-desc' | 'rate-asc' | 'rate-desc' | 'experience-desc' | 'newest'
  page: number
}

export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY'
export type VerificationStatus = 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'

export interface HelperSearchItem {
  id: string
  firstName: string
  bio: string | null
  city: string | null
  yearsOfExperience: number
  hourlyRate: number | null
  languages: string[]
  hasTransportation: boolean
  isIdentityVerified: boolean
  services: HelperSearchService[]
}

export interface HelperSearchService {
  id: string
  name: string
  slug: string
  hourlyRate: number
}

export interface HelperSearchResponse {
  success: true
  data: HelperSearchItem[]
  pagination: {
    page: number
    pageSize: number
    totalItems: number
    totalPages: number
  }
}
