export type NotificationType =
  | 'BOOKING_REQUESTED' | 'BOOKING_ACCEPTED' | 'BOOKING_DECLINED'
  | 'BOOKING_CANCELLED' | 'BOOKING_STARTED' | 'BOOKING_COMPLETED'
  | 'NEW_MESSAGE' | 'REVIEW_RECEIVED' | 'INCIDENT_SUBMITTED' | 'DISPUTE_UPDATED' | 'SYSTEM'

export type Notification = {
  id: string
  type: NotificationType
  title: string
  message: string
  link: string | null
  readAt: string | null
  createdAt: string
}

export type NotificationPage = {
  notifications: Notification[]
  nextCursor: string | null
}
