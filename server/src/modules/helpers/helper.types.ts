import type { Prisma } from '@prisma/client'

export interface PublicHelperInput {
  id: string
  firstName: string
  biography: string | null
  profilePhotoUrl: string | null
  city: string | null
  yearsExperience: number
  languages: string[]
  hasTransportation: boolean
  identityVerificationStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  backgroundCheckStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  vulnerableSectorStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  firstAidStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  hourlyRate: Prisma.Decimal | null
  averageRating: Prisma.Decimal
  ratingCount: number
  availability: Array<{ dayOfWeek: string; startTime: string; endTime: string }>
  services: Array<{
    customHourlyRate: Prisma.Decimal | null
    service: { id: string; slug: string; name: string }
  }>
}

export interface PublicService {
  id: string
  slug: string
  name: string
  description: string | null
}
