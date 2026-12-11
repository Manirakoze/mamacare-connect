import type { Notification, NotificationType } from '@prisma/client'

export type CreateNotificationInput = {
  userId: string
  type: NotificationType
  title: string
  message: string
  link?: string
}

export type NotificationRecord = Pick<
  Notification,
  'id' | 'userId' | 'type' | 'title' | 'message' | 'link' | 'readAt' | 'createdAt'
>

export type PublicNotification = Omit<NotificationRecord, 'userId'>

export type NotificationPage = {
  notifications: PublicNotification[]
  nextCursor: string | null
}
