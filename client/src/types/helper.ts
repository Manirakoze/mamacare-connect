import type { HelperServiceSelection, Service } from './service'

export type VerificationStatus = 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY'

export interface AvailabilityPeriod {
  id?: string
  dayOfWeek: DayOfWeek
  startTime: string
  endTime: string
}

export interface HelperProfile {
  id: string
  firstName: string
  lastName: string
  bio: string | null
  profilePhotoUrl: string | null
  city: string | null
  postalCode: string | null
  serviceRadiusKm: number
  yearsOfExperience: number | null
  languages: string[]
  hourlyRate: number | null
  hasTransportation: boolean
  approvalStatus: ApprovalStatus
  identityVerificationStatus: VerificationStatus
  backgroundCheckStatus: VerificationStatus
  vulnerableSectorStatus: VerificationStatus
  firstAidStatus: VerificationStatus
  services: Array<{ service: Service; hourlyRate: number | null }>
  availability: AvailabilityPeriod[]
  updatedAt: string
}

export interface HelperCompletion {
  complete: boolean
  percentage: number
  missingFields: string[]
  approvalReady: boolean
  approvalPrerequisites: Record<string, boolean>
  sections: Record<string, boolean>
}

export interface HelperProfileUpdate {
  bio?: string
  profilePhotoUrl?: string | null
  yearsOfExperience?: number
  hourlyRate?: number
  city?: string
  postalCode?: string
  serviceRadiusKm?: number
  languages?: string[]
  hasTransportation?: boolean
}

export interface HelperServicesUpdate { services: HelperServiceSelection[] }
export interface HelperAvailabilityUpdate { availability: Array<Omit<AvailabilityPeriod, 'id'>> }
