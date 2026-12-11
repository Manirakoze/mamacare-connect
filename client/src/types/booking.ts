export type BookingStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED' | 'IN_PROGRESS' | 'COMPLETED' | 'DISPUTED'
export type PaymentStatus = 'NOT_REQUIRED' | 'PENDING' | 'AUTHORIZED' | 'PAID' | 'FAILED' | 'REFUNDED'
export type BookingListMode = 'upcoming' | 'past'

export interface BookingPerson { id: string; firstName: string; lastName: string }
export interface BookingService { id: string; slug: string; name: string }
export interface BookingHistoryEntry {
  id: string
  fromStatus: BookingStatus | null
  toStatus: BookingStatus
  reason: string | null
  createdAt: string
}

export interface Booking {
  id: string
  status: BookingStatus
  paymentStatus: PaymentStatus
  startsAt: string
  endsAt: string
  durationMinutes: number
  hourlyRate: number
  subtotal: number
  platformFee: number
  total: number
  addressLine1: string | null
  addressLine2: string | null
  city: string
  postalCode: string | null
  notes: string | null
  cancellationReason: string | null
  completedAt: string | null
  createdAt: string
  service: BookingService
  family: BookingPerson
  helper: BookingPerson
  review?: { id: string; rating: number; category1Rating: number | null; category2Rating: number | null; category3Rating: number | null; comment: string | null; helperReply: string | null; repliedAt: string | null; createdAt: string; updatedAt: string } | null
  statusHistory: BookingHistoryEntry[]
}

export interface BookingPage {
  items: Booking[]
  pagination: { page: number; pageSize: number; total: number; totalPages: number }
}

export interface BookingFilters {
  page: number
  pageSize?: number
  status?: BookingStatus
  mode?: BookingListMode
}

export interface CreateBookingInput {
  helperId: string
  serviceId: string
  date: string
  startTime: string
  durationMinutes: number
  serviceAddress: string
  city: string
  postalCode: string
  specialInstructions?: string
  cancellationPolicyAccepted: boolean
}
