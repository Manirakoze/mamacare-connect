export type PublicIncidentResponse = {
  id: string
  message: string
  createdAt: Date
}

export type PublicIncident = {
  id: string
  bookingId: string | null
  type: string
  priority: string
  status: string
  title: string
  description: string
  resolution: string | null
  resolvedAt: Date | null
  closedAt: Date | null
  createdAt: Date
  updatedAt: Date
  responses: PublicIncidentResponse[]
}

export type IncidentPage = {
  incidents: PublicIncident[]
  nextCursor: string | null
}
