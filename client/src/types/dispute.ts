export type DisputeStatus = 'OPEN' | 'UNDER_REVIEW' | 'AWAITING_FAMILY' |
  'AWAITING_HELPER' | 'RESOLVED' | 'CLOSED'
export type DisputeResolution = 'NO_ACTION' | 'WARNING_ISSUED' | 'PARTIAL_REFUND' |
  'FULL_REFUND' | 'HELPER_COMPENSATED' | 'ACCOUNT_SUSPENDED' | 'OTHER'
export type DisputeHistory = {
  id: string
  actorId: string | null
  fromStatus: DisputeStatus | null
  toStatus: DisputeStatus
  note: string | null
  createdAt: string
}
export type Dispute = {
  id: string
  bookingId: string
  openedById: string
  status: DisputeStatus
  reason: string
  familyStatement: string | null
  helperStatement: string | null
  resolution: DisputeResolution | null
  resolutionNotes: string | null
  resolvedAt: string | null
  closedAt: string | null
  createdAt: string
  updatedAt: string
  history: DisputeHistory[]
}
export type AdminDispute = Dispute & {
  assignedToId: string | null
  adminNotes: string | null
  booking: {
    familyId: string
    helperId: string
    startDateTime: string
    endDateTime: string
    service: { id: string; name: string }
  }
  history: DisputeHistory[]
}
export type DisputePage<T = Dispute> = { disputes: T[]; nextCursor: string | null }
