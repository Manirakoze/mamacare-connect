export type BookingStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'

export interface Booking {
  id: string
  status: BookingStatus
  paymentStatus: 'NOT_REQUIRED' | 'READY' | 'MOCK_PAID'
  startsAt: string
  endsAt: string
  durationMinutes: number
  hourlyRate: number
  subtotal: number
  addressLine1: string | null
  addressLine2: string | null
  city: string
  postalCode: string | null
  notes: string | null
  cancellationReason: string | null
  createdAt: string
  service: { id: string; slug: string; name: string }
  family: { id: string; firstName: string; lastName: string }
  helper: { id: string; firstName: string; lastName: string; profilePhotoUrl: string | null }
  statusHistory: Array<{ id: string; fromStatus: BookingStatus | null; toStatus: BookingStatus; reason: string | null; createdAt: string }>
}

export interface CreateBookingInput {
  helperId: string
  serviceSlug: string
  date: string
  startTime: string
  durationMinutes: number
  addressLine1: string
  addressLine2?: string
  city: string
  postalCode: string
  notes?: string
}

export interface BookingPage {
  items: Booking[]
  pagination: { page: number; pageSize: number; total: number; totalPages: number }
}

export interface AppNotification {
  id: string
  title: string
  message: string
  readAt: string | null
  createdAt: string
}
