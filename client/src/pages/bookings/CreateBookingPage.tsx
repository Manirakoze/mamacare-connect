import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createBooking } from '../../api/booking-api'
import { getPublicHelper } from '../../api/marketplace-api'
import { bookingSchema, type BookingFormValues } from '../../schemas/booking-schema'
import { useQuery } from '@tanstack/react-query'
import { BookingPriceSummary } from '../../components/bookings/BookingPriceSummary'

const minimumBookingDate = (() => new Date().toISOString().slice(0, 10))()

const durationOptions = Array.from({ length: 21 }, (_, index) => 120 + index * 30)
export function CreateBookingPage() {
  const { helperId = '' } = useParams()
  const navigate = useNavigate()
  const helperQuery = useQuery({ queryKey: ['public-helper', helperId], queryFn: () => getPublicHelper(helperId), enabled: Boolean(helperId) })
  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      helperId,
      serviceId: '',
      date: '',
      startTime: '',
      durationMinutes: 120,
      serviceAddress: '',
      city: '',
      postalCode: '',
      specialInstructions: '',
      cancellationPolicyAccepted: false,
    },
  })
  const mutation = useMutation({ mutationFn: (values: BookingFormValues) => createBooking(values, helperQuery.data?.services ?? []), onSuccess: (booking) => navigate(`/bookings/${booking.id}`, { state: { created: true } }) })
  const selectedServiceId = useWatch({ control: form.control, name: 'serviceId' })
  const durationMinutes = useWatch({ control: form.control, name: 'durationMinutes' })
  const selectedDate = useWatch({ control: form.control, name: 'date' })
  const selectedStartTime = useWatch({ control: form.control, name: 'startTime' })
  const selectedService = helperQuery.data?.services.find((entry) => entry.service.id === selectedServiceId)
  const effectiveRate = selectedService?.hourlyRate ?? helperQuery.data?.hourlyRate ?? 0
  const estimate = useMemo(() => {
    const subtotal = Math.round(effectiveRate * 100 * (durationMinutes / 60)) / 100
    const platformFee = Math.round(subtotal * 100 * 0.1) / 100
    return { hourlyRate: effectiveRate, durationMinutes, subtotal, platformFee, total: subtotal + platformFee }
  }, [durationMinutes, effectiveRate])
  const localDateTime = useMemo(() => {
    if (!selectedDate || !selectedStartTime) return ''
    const dateTime = new Date(`${selectedDate}T${selectedStartTime}:00`)
    return dateTime.toLocaleString()
  }, [selectedDate, selectedStartTime])
  if (helperQuery.isPending) return <p>Loading helper…</p>
  if (helperQuery.isError) return <p role="alert" className="form-error">Unable to load helper.</p>
  return <section className="booking-page"><p className="eyebrow">Booking request</p><h2>Request {helperQuery.data.firstName}</h2><p>Service addresses remain private until the helper accepts. All times below are shown in your local time zone.</p><form className="booking-form helper-panel" onSubmit={form.handleSubmit((values) => mutation.mutate(values))} noValidate><label className="form-field">Service<select {...form.register('serviceId')}><option value="">Choose a service</option>{helperQuery.data.services.map((entry) => <option value={entry.service.id} key={entry.service.id}>{entry.service.name} — ${(entry.hourlyRate ?? helperQuery.data.hourlyRate ?? 0).toFixed(2)}/hr</option>)}</select></label><div className="form-grid"><label className="form-field">Date<input type="date" min={minimumBookingDate} {...form.register('date')} /></label><label className="form-field">Start time<input type="time" step={1800} {...form.register('startTime')} /></label><label className="form-field">Duration<select {...form.register('durationMinutes', { valueAsNumber: true })}>{durationOptions.map((minutes) => <option value={minutes} key={minutes}>{minutes / 60} hours</option>)}</select></label></div><p className="form-note">Local time: {localDateTime}</p><label className="form-field">Service address<input autoComplete="street-address" {...form.register('serviceAddress')} /></label><div className="form-grid"><label className="form-field">City<input {...form.register('city')} /></label><label className="form-field">Postal code<input {...form.register('postalCode')} /></label></div><label className="form-field">Special instructions<textarea maxLength={1000} {...form.register('specialInstructions')} /></label><BookingPriceSummary booking={estimate} /><label className="checkbox-label"><input type="checkbox" {...form.register('cancellationPolicyAccepted')} /> I accept the cancellation policy and understand an accepted booking requires notice to cancel.</label>{Object.values(form.formState.errors).map((error, index) => error?.message ? <p className="form-error" key={`${error.message}-${index}`}>{error.message}</p> : null)}{mutation.isError ? <p role="alert" className="form-error">{mutation.error instanceof Error ? mutation.error.message : 'Unable to request booking.'}</p> : null}<button className="button button--primary" disabled={mutation.isPending} type="submit">{mutation.isPending ? 'Sending request…' : 'Send booking request'}</button></form></section>
}
