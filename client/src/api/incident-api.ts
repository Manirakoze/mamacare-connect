import { apiRequest } from './api-client'
import type { Incident, AdminIncident, IncidentPage, IncidentResponse, IncidentStatus, IncidentPriority, IncidentType } from '../types/incident'
import type { IncidentInput } from '../schemas/incident-schema'

type IncidentResult<T> = T & { emergencyNotice: string }
export function getMyIncidents(): Promise<IncidentResult<IncidentPage>> {
  return apiRequest('/incidents/me')
}
export function getIncident(id: string): Promise<IncidentResult<{ incident: Incident }>> {
  return apiRequest(`/incidents/${encodeURIComponent(id)}`)
}
export function createIncident(bookingId: string, input: IncidentInput): Promise<IncidentResult<{ incident: Incident }>> {
  return apiRequest(`/bookings/${encodeURIComponent(bookingId)}/incidents`, {
    method: 'POST', body: JSON.stringify({ type: input.type, title: input.title, description: input.description }),
  })
}
export function respondToIncident(id: string, message: string): Promise<IncidentResult<{ response: IncidentResponse }>> {
  return apiRequest(`/incidents/${encodeURIComponent(id)}/responses`, {
    method: 'POST', body: JSON.stringify({ message }),
  })
}
export function getAdminIncident(id: string): Promise<IncidentResult<{ incident: AdminIncident }>> {
  return apiRequest(`/admin/incidents/${encodeURIComponent(id)}`)
}
export function updateAdminIncident(id: string, action: 'assign' | 'status' | 'priority' | 'resolve' | 'notes', payload: Record<string, unknown>): Promise<IncidentResult<{ incident: AdminIncident }>> {
  return apiRequest(`/admin/incidents/${encodeURIComponent(id)}/${action}`, { method: 'PATCH', body: JSON.stringify(payload) })
}
export function addAdminIncidentResponse(id: string, message: string): Promise<IncidentResult<{ incident: AdminIncident }>> {
  return apiRequest(`/admin/incidents/${encodeURIComponent(id)}/responses`, { method: 'POST', body: JSON.stringify({ message }) })
}
export type IncidentStatusInput = { status: IncidentStatus; note?: string }
export type IncidentPriorityInput = { priority: IncidentPriority }
export type AdminIncidentFilters = {
  status?: IncidentStatus
  priority?: IncidentPriority
  type?: IncidentType
  from?: string
  to?: string
  cursor?: string
}
export function getAdminIncidents(filters: AdminIncidentFilters = {}): Promise<IncidentResult<IncidentPage<AdminIncident>>> {
  const params = new URLSearchParams({ limit: '20' })
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value)
  return apiRequest(`/admin/incidents?${params.toString()}`)
}
