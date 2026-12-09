import type { BookingStatus, UserRole } from '@prisma/client'

export interface BookingListInput {
  page: number
  pageSize: number
  status?: BookingStatus | undefined
  upcoming?: boolean | undefined
  past?: boolean | undefined
}

export interface TransitionActor {
  userId: string
  role: UserRole
}
