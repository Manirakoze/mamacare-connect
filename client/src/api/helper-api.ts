import type {
  HelperAvailabilityUpdate,
  HelperCompletion,
  HelperProfile,
  HelperProfileUpdate,
  HelperServicesUpdate,
} from '../types/helper'
import { apiRequest } from './api-client'

export async function getMyHelperProfile(): Promise<HelperProfile> {
  return (await apiRequest<{ helper: HelperProfile }>('/helpers/me')).helper
}
export async function updateMyHelperProfile(input: HelperProfileUpdate): Promise<HelperProfile> {
  return (await apiRequest<{ helper: HelperProfile }>('/helpers/me', { method: 'PATCH', body: JSON.stringify(input) })).helper
}
export async function updateMyServices(input: HelperServicesUpdate): Promise<HelperProfile> {
  return (await apiRequest<{ helper: HelperProfile }>('/helpers/me/services', { method: 'PUT', body: JSON.stringify(input) })).helper
}
export async function updateMyAvailability(input: HelperAvailabilityUpdate): Promise<HelperProfile> {
  return (await apiRequest<{ helper: HelperProfile }>('/helpers/me/availability', { method: 'PUT', body: JSON.stringify(input) })).helper
}
export function getMyHelperCompletion(): Promise<HelperCompletion> {
  return apiRequest('/helpers/me/completion')
}
