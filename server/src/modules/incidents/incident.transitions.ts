import type { IncidentStatus } from '@prisma/client'

const transitions: Record<IncidentStatus, readonly IncidentStatus[]> = {
  OPEN: ['UNDER_REVIEW', 'NEEDS_INFORMATION', 'RESOLVED', 'CLOSED'],
  UNDER_REVIEW: ['NEEDS_INFORMATION', 'RESOLVED', 'CLOSED'],
  NEEDS_INFORMATION: ['UNDER_REVIEW', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
}

export function canTransitionIncident(from: IncidentStatus, to: IncidentStatus): boolean {
  return transitions[from].includes(to)
}
