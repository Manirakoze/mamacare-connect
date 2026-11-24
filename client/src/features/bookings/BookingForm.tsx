import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { useAuth } from '../auth/useAuth'
import type { HelperProfile } from '../marketplace/marketplace.types'
import { createBooking } from './booking.api'

const schema = z.object({
  serviceSlug: z.string().min(1, 'Select a service.'), date: z.iso.date(), startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Select a start time.'),
  durationMinutes: z.number().int().min(30).max(480), addressLine1: z.string().trim().min(5), addressLine2: z.string().trim().optional(),
  city: z.string().trim().min(2), postalCode: z.string().trim().min(3), notes: z.string().trim().optional(),
})
type Values = z.infer<typeof schema>

export function BookingForm({ helper }: { helper: HelperProfile }) {
  const { accessToken } = useAuth()
  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { durationMinutes: 120 } })
  const mutation = useMutation({
    mutationFn: (values: Values) => createBooking({
      helperId: helper.id,
      serviceSlug: values.serviceSlug,
      date: values.date,
      startTime: values.startTime,
      durationMinutes: values.durationMinutes,
      addressLine1: values.addressLine1,
      city: values.city,
      postalCode: values.postalCode,
      ...(values.addressLine2 ? { addressLine2: values.addressLine2 } : {}),
      ...(values.notes ? { notes: values.notes } : {}),
    }, accessToken ?? ''),
  })
  // useWatch provides reactive values without invoking react-hook-form watch() in memoized render logic.
  const durationMinutes = useWatch({ control, name: 'durationMinutes' })
  const serviceSlug = useWatch({ control, name: 'serviceSlug' })
  const selectedService = helper.services.find((entry) => entry.service.slug === serviceSlug)
  const estimate = ((selectedService?.hourlyRate ?? helper.hourlyRate ?? 0) * Number(durationMinutes || 0)) / 60

  const onSubmit = (values: Values): void => {
    mutation.mutate(values, { onSuccess: () => reset() })
  }

  const input = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm'
  return <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"><h3 className="text-lg font-bold text-slate-900">Request this helper</h3>{mutation.isSuccess ? <p role="status" className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">Booking request sent. The helper has been notified.</p> : null}{mutation.isError ? <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{mutation.error instanceof Error ? mutation.error.message : 'Unable to create booking.'}</p> : null}<label className="block text-sm font-medium">Service<select {...register('serviceSlug')} className={input}><option value="">Choose a service</option>{helper.services.map(({ service }) => <option key={service.slug} value={service.slug}>{service.name}</option>)}</select>{errors.serviceSlug ? <span className="text-xs text-red-700">{errors.serviceSlug.message}</span> : null}</label><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium">Date<input type="date" min={new Date().toISOString().slice(0, 10)} {...register('date')} className={input} /></label><label className="text-sm font-medium">Start time<input type="time" {...register('startTime')} className={input} /></label></div><label className="block text-sm font-medium">Duration<select {...register('durationMinutes', { setValueAs: (value: string) => Number(value) })} className={input}><option value={30}>30 minutes</option><option value={60}>1 hour</option><option value={120}>2 hours</option><option value={180}>3 hours</option><option value={240}>4 hours</option><option value={480}>8 hours</option></select></label><label className="block text-sm font-medium">Address<input autoComplete="street-address" {...register('addressLine1')} className={input} /></label><label className="block text-sm font-medium">Address line 2<input {...register('addressLine2')} className={input} /></label><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium">City<input autoComplete="address-level2" {...register('city')} defaultValue={helper.city ?? ''} className={input} /></label><label className="text-sm font-medium">Postal code<input autoComplete="postal-code" {...register('postalCode')} className={input} /></label></div><label className="block text-sm font-medium">Notes<textarea rows={3} {...register('notes')} className={input} /></label><div className="rounded-md bg-slate-50 p-3 text-sm"><span className="text-slate-600">Estimated subtotal</span><strong className="ml-2 text-slate-900">${estimate.toFixed(2)}</strong><p className="mt-1 text-xs text-slate-500">The helper-specific rate is saved when the request is created. No online payment is collected.</p></div><button type="submit" disabled={mutation.isPending || !accessToken} className="w-full rounded-md bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:bg-rose-300">{mutation.isPending ? 'Sending request…' : 'Request booking'}</button></form>
}
