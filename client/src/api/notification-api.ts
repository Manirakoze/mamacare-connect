import { apiRequest } from './api-client'
import type { Notification, NotificationPage } from '../types/notification'

export function getNotifications(unreadOnly = false, cursor?: string, limit = 20): Promise<NotificationPage> {
  const params = new URLSearchParams({ limit: String(limit) })
  if (unreadOnly) params.set('unreadOnly', 'true')
  if (cursor) params.set('cursor', cursor)
  return apiRequest(`/notifications?${params.toString()}`)
}
export function getUnreadCount(): Promise<{ unreadCount: number }> {
  return apiRequest('/notifications/unread-count')
}
export async function markNotificationRead(id: string): Promise<Notification> {
  return (await apiRequest<{ notification: Notification }>(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' })).notification
}
export async function markAllNotificationsRead(): Promise<{ updatedCount: number }> {
  return apiRequest('/notifications/read-all', { method: 'PATCH' })
}
export async function deleteNotification(id: string): Promise<void> {
  await apiRequest(`/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
