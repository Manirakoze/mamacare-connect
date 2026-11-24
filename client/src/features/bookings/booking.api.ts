import { clientEnv } from '../../lib/env'
import type { AppNotification, Booking, BookingPage, CreateBookingInput } from './booking.types'

async function request<T>(path: string, accessToken: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${clientEnv.VITE_API_BASE_URL}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${accessToken}`, ...(init?.headers ?? {}) },
  })
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } }
    throw new Error(payload.error?.message ?? 'Booking request failed.')
  }
  return (await response.json()) as T
}

export function fetchBookings(accessToken: string, page = 1): Promise<BookingPage> {
  return request(`/bookings?page=${page}`, accessToken)
}

export function fetchNotifications(accessToken: string): Promise<{ notifications: AppNotification[] }> {
  return request('/bookings/notifications', accessToken)
}

export async function createBooking(input: CreateBookingInput, accessToken: string): Promise<Booking> {
  const payload = await request<{ booking: Booking }>('/bookings', accessToken, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  })
  return payload.booking
}

export async function actOnBooking(bookingId: string, action: 'accept' | 'decline' | 'start' | 'complete' | 'cancel', accessToken: string, reason?: string): Promise<Booking> {
  const payload = await request<{ booking: Booking }>(`/bookings/${bookingId}/${action}`, accessToken, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(reason ? { reason } : {}) }),
  })
  return payload.booking
}
