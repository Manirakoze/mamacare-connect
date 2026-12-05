import { clientEnv } from '../../lib/env'
import type { AppNotification, Booking, BookingPage, CreateBookingInput } from './booking.types'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${clientEnv.VITE_API_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: init?.headers,
  })
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } }
    throw new Error(payload.error?.message ?? 'Booking request failed.')
  }
  return (await response.json()) as T
}

export function fetchBookings(page = 1): Promise<BookingPage> {
  return request(`/bookings?page=${page}`)
}

export function fetchNotifications(): Promise<{ notifications: AppNotification[] }> {
  return request('/bookings/notifications')
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  const payload = await request<{ booking: Booking }>('/bookings', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  })
  return payload.booking
}

export async function actOnBooking(bookingId: string, action: 'accept' | 'decline' | 'start' | 'complete' | 'cancel', reason?: string): Promise<Booking> {
  const payload = await request<{ booking: Booking }>(`/bookings/${bookingId}/${action}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(reason ? { reason } : {}) }),
  })
  return payload.booking
}
