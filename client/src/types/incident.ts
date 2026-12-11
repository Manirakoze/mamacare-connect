export type IncidentType = 'SAFETY_CONCERN' | 'NO_SHOW' | 'PROPERTY_DAMAGE' |
  'INAPPROPRIATE_BEHAVIOUR' | 'PAYMENT_PROBLEM' | 'CHILDCARE_CONCERN' |
  'SERVICE_QUALITY' | 'OTHER'
export type IncidentStatus = 'OPEN' | 'UNDER_REVIEW' | 'NEEDS_INFORMATION' | 'RESOLVED' | 'CLOSED'
export type IncidentPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

export type IncidentResponse = { id: string; message: string; createdAt: string }
export type IncidentHistory = {
  id: string
  actorId: string | null
  fromStatus: IncidentStatus | null
  toStatus: IncidentStatus
  note: string | null
  createdAt: string
}
export type Incident = {
  id: string
  bookingId: string | null
  type: IncidentType
  priority: IncidentPriority
  status: IncidentStatus
  title: string
  description: string
  resolution: string | null
  resolvedAt: string | null
  closedAt: string | null
  createdAt: string
  updatedAt: string
  responses: IncidentResponse[]
}
export type AdminIncident = Incident & {
  adminNotes: string | null
  reporter: { id: string; firstName: string; lastName: string; email: string; role: string }
  assignedTo: { id: string; firstName: string; lastName: string; email: string } | null
  history: IncidentHistory[]
}
export type IncidentPage<T = Incident> = { incidents: T[]; nextCursor: string | null }
