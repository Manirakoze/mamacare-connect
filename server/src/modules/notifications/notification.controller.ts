import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import { notificationListSchema } from './notification.schemas.js'
import {
  deleteNotification,
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notification.service.js'

function requireAuth(request: Request): NonNullable<Request['auth']> {
  if (!request.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }
  return request.auth
}

function notificationId(request: Request): string {
  const value = request.params.notificationId
  if (typeof value !== 'string' || !value) {
    throw new AppError('Notification ID is required.', 400, 'INVALID_NOTIFICATION_ID')
  }
  return value
}

export async function list(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  const input = notificationListSchema.parse(request.query)
  response.status(200).json(await listNotifications(auth.userId, input))
}

export async function unreadCount(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  response.status(200).json({ unreadCount: await getUnreadNotificationCount(auth.userId) })
}

export async function markRead(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  response.status(200).json({
    notification: await markNotificationRead(notificationId(request), auth.userId),
  })
}

export async function markAllRead(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  response.status(200).json({ updatedCount: await markAllNotificationsRead(auth.userId) })
}

export async function remove(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  await deleteNotification(notificationId(request), auth.userId)
  response.status(204).send()
}
