export interface MarketplaceService {
  slug: string
  name: string
}

export interface HelperService {
  hourlyRate: number
  service: MarketplaceService
}

export interface HelperAvailability {
  dayOfWeek: number
  startTime: string
  endTime: string
}

export interface HelperProfile {
  id: string
  firstName: string
  lastName: string
  biography: string | null
  profilePhotoUrl: string | null
  city: string | null
  postalCodes: string[]
  serviceRadius: number | null
  yearsExperience: number
  languages: string[]
  hourlyRate: number | null
  hasTransportation: boolean
  identityVerificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'NOT_STARTED'
  backgroundCheckStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'NOT_STARTED'
  averageRating: number
  ratingCount: number
  services: HelperService[]
  availability: HelperAvailability[]
}

export interface HelperFilters {
  city?: string
  service?: string
  dayOfWeek?: number
  language?: string
  minRate?: number
  maxRate?: number
  transportation?: 'true' | 'false'
  minRating?: number
  page: number
}

export interface HelperSearchResponse {
  items: HelperProfile[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}
