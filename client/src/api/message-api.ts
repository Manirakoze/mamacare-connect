import { apiRequest } from './api-client'
import type { Message, MessagePage } from '../types/message'

export async function getMessages(bookingId: string, cursor?: string): Promise<MessagePage> {
  const params = new URLSearchParams({ limit: '20' })
  if (cursor) params.set('cursor', cursor)
  return apiRequest(`/bookings/${encodeURIComponent(bookingId)}/messages?${params.toString()}`)
}
export async function sendMessage(bookingId: string, content: string): Promise<Message> {
  return (await apiRequest<{ message: Message }>(`/bookings/${encodeURIComponent(bookingId)}/messages`, {
    method: 'POST', body: JSON.stringify({ content }),
  })).message
}
export async function markMessageRead(messageId: string): Promise<Message> {
  return (await apiRequest<{ message: Message }>(`/messages/${encodeURIComponent(messageId)}/read`, { method: 'PATCH' })).message
}
export async function editMessage(messageId: string, content: string): Promise<Message> {
  return (await apiRequest<{ message: Message }>(`/messages/${encodeURIComponent(messageId)}`, {
    method: 'PATCH', body: JSON.stringify({ content }),
  })).message
}
export async function deleteMessage(messageId: string): Promise<Message> {
  return (await apiRequest<{ message: Message }>(`/messages/${encodeURIComponent(messageId)}`, { method: 'DELETE' })).message
}
