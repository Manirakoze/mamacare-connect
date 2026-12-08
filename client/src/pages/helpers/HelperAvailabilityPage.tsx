import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getMyHelperProfile, updateMyAvailability } from '../../api/helper-api'
import { AvailabilityEditor } from '../../components/helpers/AvailabilityEditor'
import { availabilitySchema, type AvailabilityFormValues } from '../../schemas/availability-schema'

export function HelperAvailabilityPage() {
  const client = useQueryClient()
  const profile = useQuery({ queryKey: ['helper-me'], queryFn: getMyHelperProfile })
  const form = useForm<AvailabilityFormValues>({
    resolver: zodResolver(availabilitySchema),
    defaultValues: { periods: [] },
  })
  useEffect(() => {
    if (profile.data) form.reset({ periods: profile.data.availability })
  }, [form, profile.data])
  const mutation = useMutation({
    mutationFn: (values: AvailabilityFormValues) => updateMyAvailability({ availability: values.periods }),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['helper-me'] }); void client.invalidateQueries({ queryKey: ['helper-completion'] }) },
  })
  if (profile.isPending) return <p>Loading availability…</p>
  if (profile.isError) return <p role="alert" className="form-error">Unable to load availability.</p>
  return <section className="helper-page"><p className="eyebrow">Weekly availability</p><h2>Set your working windows</h2><form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} noValidate><AvailabilityEditor form={form} disabled={mutation.isPending} /><button className="button button--primary" disabled={mutation.isPending || form.formState.isSubmitting} type="submit">{mutation.isPending ? 'Saving availability…' : 'Save availability'}</button></form>{mutation.isError ? <p role="alert" className="form-error">{mutation.error instanceof Error ? mutation.error.message : 'Availability is invalid.'}</p> : null}{mutation.isSuccess ? <p role="status" className="status-pill">Availability saved and sent for review.</p> : null}</section>
}
