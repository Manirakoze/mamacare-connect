import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getMyHelperProfile, updateMyServices } from '../../api/helper-api'
import { getServices } from '../../api/service-api'
import { ServiceSelector } from '../../components/helpers/ServiceSelector'
import type { HelperServiceSelection } from '../../types/service'

export function HelperServicesPage() {
  const client = useQueryClient()
  const profile = useQuery({ queryKey: ['helper-me'], queryFn: getMyHelperProfile })
  const services = useQuery({ queryKey: ['services'], queryFn: getServices })
  const [selected, setSelected] = useState<HelperServiceSelection[] | null>(null)
  const selection = selected ?? (profile.data?.services.map((item) => ({
    serviceId: item.service.id,
    ...(item.hourlyRate !== null ? { customHourlyRate: item.hourlyRate } : {}),
  })) ?? [])
  const mutation = useMutation({
    mutationFn: () => updateMyServices({ services: selection }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['helper-me'] })
      void client.invalidateQueries({ queryKey: ['helper-completion'] })
    },
  })
  if (profile.isPending || services.isPending) return <p>Loading services…</p>
  if (profile.isError || services.isError) return <p role="alert" className="form-error">Unable to load services.</p>
  return <section className="helper-page">
    <p className="eyebrow">Services</p>
    <h2>Select the support you offer</h2>
    <p>Select at least one service. Custom rates override your general rate for that service.</p>
    <ServiceSelector services={services.data} selected={selection} disabled={mutation.isPending} onChange={setSelected} />
    {selection.length === 0 ? <p className="form-error" role="alert">Select at least one service.</p> : null}
    <button className="button button--primary" disabled={selection.length === 0 || mutation.isPending} onClick={() => mutation.mutate()}>
      {mutation.isPending ? 'Saving services…' : 'Save services'}
    </button>
    {mutation.isSuccess ? <p className="status-pill">Services saved.</p> : null}
    {mutation.isError ? <p className="form-error">{mutation.error instanceof Error ? mutation.error.message : 'Unable to save services.'}</p> : null}
  </section>
}
