import type { HelperFilters, HelperSearchResponse, PublicAvailability } from '../types/marketplace'
import { apiRequest } from './api-client'

export interface PublicHelperDetail {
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
  verificationBadges: string[]
  ratingCount: number
  availability: PublicAvailability[]
  services: Array<{ hourlyRate: number; service: { id?: string; name: string; slug: string } }>
}

export function searchHelpers(filters: HelperFilters): Promise<HelperSearchResponse> {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }
  return apiRequest(`/helpers?${params.toString()}`)
}

export async function getPublicHelper(helperId: string): Promise<PublicHelperDetail> {
  return (await apiRequest<{ helper: PublicHelperDetail }>(`/helpers/${encodeURIComponent(helperId)}`)).helper
}
