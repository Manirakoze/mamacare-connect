import type { DisputeStatus } from '@prisma/client'

const transitions: Record<DisputeStatus, readonly DisputeStatus[]> = {
  OPEN: ['UNDER_REVIEW', 'AWAITING_FAMILY', 'AWAITING_HELPER'],
  UNDER_REVIEW: ['AWAITING_FAMILY', 'AWAITING_HELPER', 'RESOLVED'],
  AWAITING_FAMILY: ['UNDER_REVIEW', 'AWAITING_HELPER', 'RESOLVED'],
  AWAITING_HELPER: ['UNDER_REVIEW', 'AWAITING_FAMILY', 'RESOLVED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
}

export function canTransitionDispute(from: DisputeStatus, to: DisputeStatus): boolean {
  return transitions[from].includes(to)
}
