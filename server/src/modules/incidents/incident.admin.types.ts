import type { IncidentPriority, IncidentStatus } from '@prisma/client'
import type { PublicIncident } from './incident.types.js'

export type AdminIncident = PublicIncident & {
  reporter: {
    id: string
    firstName: string
    lastName: string
    email: string
    role: string
  }
  assignedTo: {
    id: string
    firstName: string
    lastName: string
    email: string
  } | null
  adminNotes: string | null
  history: Array<{
    id: string
    actorId: string | null
    fromStatus: IncidentStatus | null
    toStatus: IncidentStatus
    note: string | null
    createdAt: Date
  }>
}

export type AdminIncidentPage = {
  incidents: AdminIncident[]
  nextCursor: string | null
}

export type IncidentActionInput = {
  status?: IncidentStatus
  priority?: IncidentPriority
}
