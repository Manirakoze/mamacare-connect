import type { HelperProfile } from '../types/helper'
import { apiRequest } from './api-client'

export interface PendingHelper {
  id: string
  firstName: string
  lastName: string
  city: string | null
  yearsExperience: number
  approvalStatus: string
  createdAt: string
}

export async function getPendingHelpers(): Promise<PendingHelper[]> {
  return (await apiRequest<{ helpers: PendingHelper[] }>('/admin/helpers/pending')).helpers
}
export async function getHelperForReview(helperId: string): Promise<HelperProfile> {
  return (await apiRequest<{ helper: HelperProfile }>(`/admin/helpers/${encodeURIComponent(helperId)}`)).helper
}
export function approveHelper(helperId: string): Promise<unknown> {
  return apiRequest(`/admin/helpers/${encodeURIComponent(helperId)}/approve`, { method: 'PATCH' })
}
export function rejectHelper(helperId: string, reason: string): Promise<unknown> {
  return apiRequest(`/admin/helpers/${encodeURIComponent(helperId)}/reject`, { method: 'PATCH', body: JSON.stringify({ reason }) })
}
export function suspendHelper(helperId: string, reason: string): Promise<unknown> {
  return apiRequest(`/admin/helpers/${encodeURIComponent(helperId)}/suspend`, { method: 'PATCH', body: JSON.stringify({ reason }) })
}
