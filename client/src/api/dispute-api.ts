import { apiRequest } from './api-client'
import type { AdminDispute, Dispute, DisputePage } from '../types/dispute'
import type { DisputeInput } from '../schemas/dispute-schema'

export function getMyDisputes(cursor?: string): Promise<DisputePage> {
  const params = new URLSearchParams({ limit: '20' })
  if (cursor) params.set('cursor', cursor)
  return apiRequest(`/disputes/me?${params.toString()}`)
}
export function getDispute(id: string): Promise<{ dispute: Dispute }> {
  return apiRequest(`/disputes/${encodeURIComponent(id)}`)
}
export async function createDispute(bookingId: string, input: DisputeInput): Promise<Dispute> {
  return (await apiRequest<{ dispute: Dispute }>(`/bookings/${encodeURIComponent(bookingId)}/disputes`, {
    method: 'POST', body: JSON.stringify(input),
  })).dispute
}
export async function addDisputeStatement(id: string, statement: string): Promise<Dispute> {
  return (await apiRequest<{ dispute: Dispute }>(`/disputes/${encodeURIComponent(id)}/statement`, {
    method: 'POST', body: JSON.stringify({ statement }),
  })).dispute
}
export function getAdminDisputes(filters: { status?: string; from?: string; to?: string; cursor?: string } = {}): Promise<DisputePage<AdminDispute>> {
  const params = new URLSearchParams({ limit: '20' })
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value)
  return apiRequest(`/admin/disputes?${params.toString()}`)
}
export function getAdminDispute(id: string): Promise<{ dispute: AdminDispute }> {
  return apiRequest(`/admin/disputes/${encodeURIComponent(id)}`)
}
export function updateAdminDispute(id: string, action: 'assign' | 'status' | 'resolve' | 'close', payload: Record<string, unknown>): Promise<{ dispute: AdminDispute }> {
  return apiRequest(`/admin/disputes/${encodeURIComponent(id)}/${action}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  })
}
