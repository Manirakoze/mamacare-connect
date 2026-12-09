import type { Booking, BookingFilters, BookingPage, CreateBookingInput } from '../types/booking'
import type { PublicHelperDetail } from './marketplace-api'
import { apiRequest } from './api-client'

function query(filters: BookingFilters): string {
  const params = new URLSearchParams()
  params.set('page', String(filters.page))
  params.set('pageSize', String(filters.pageSize ?? 20))
  if (filters.status) params.set('status', filters.status)
  if (filters.mode) params.set(filters.mode, 'true')
  return params.toString()
}

export async function createBooking(input: CreateBookingInput, offeredServices: PublicHelperDetail['services']): Promise<Booking> {
  const selected = offeredServices.find((entry) => entry.service.id === input.serviceId)
  if (!selected) throw new Error('Choose one of the services offered by this helper.')
  const start = new Date(`${input.date}T${input.startTime}:00`)
  const end = new Date(start.getTime() + input.durationMinutes * 60_000)
  const payload = {
    helperId: input.helperId,
    serviceSlug: selected.service.slug,
    startDateTime: start.toISOString(),
    endDateTime: end.toISOString(),
    durationMinutes: input.durationMinutes,
    addressLine1: input.serviceAddress,
    city: input.city,
    postalCode: input.postalCode,
    ...(input.specialInstructions ? { notes: input.specialInstructions } : {}),
  }
  return (await apiRequest<{ booking: Booking }>('/bookings', { method: 'POST', body: JSON.stringify(payload) })).booking
}
export function getFamilyBookings(filters: BookingFilters): Promise<BookingPage> {
  return apiRequest(`/bookings/family?${query(filters)}`)
}
export function getHelperBookings(filters: BookingFilters): Promise<BookingPage> {
  return apiRequest(`/bookings/helper?${query(filters)}`)
}
export function getAdminBookings(filters: BookingFilters): Promise<BookingPage> {
  return apiRequest(`/admin/bookings?${query(filters)}`)
}
export async function getBooking(bookingId: string): Promise<Booking> {
  return (await apiRequest<{ booking: Booking }>(`/bookings/${encodeURIComponent(bookingId)}`)).booking
}
export async function getAdminBooking(bookingId: string): Promise<Booking> {
  return (await apiRequest<{ booking: Booking }>(`/admin/bookings/${encodeURIComponent(bookingId)}`)).booking
}
export async function actOnBooking(bookingId: string, action: 'accept' | 'decline' | 'start' | 'complete' | 'cancel', reason?: string): Promise<Booking> {
  return (await apiRequest<{ booking: Booking }>(`/bookings/${encodeURIComponent(bookingId)}/${action}`, {
    method: 'PATCH', body: JSON.stringify(reason ? { reason } : {}),
  })).booking
}
export async function adminActOnBooking(bookingId: string, action: 'cancel' | 'dispute', reason: string): Promise<Booking> {
  return (await apiRequest<{ booking: Booking }>(`/admin/bookings/${encodeURIComponent(bookingId)}/${action}`, {
    method: 'PATCH', body: JSON.stringify({ reason }),
  })).booking
}
