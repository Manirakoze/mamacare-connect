import type { Service } from '../../types/service'
import type { HelperServiceSelection } from '../../types/service'

interface Props {
  services: Service[]
  selected: HelperServiceSelection[]
  onChange(selected: HelperServiceSelection[]): void
  disabled?: boolean
}

export function ServiceSelector({ services, selected, onChange, disabled = false }: Props) {
  const selectedById = new Map(selected.map((item) => [item.serviceId, item]))
  const toggle = (serviceId: string) => {
    if (selectedById.has(serviceId)) {
      onChange(selected.filter((item) => item.serviceId !== serviceId))
      return
    }
    onChange([...selected, { serviceId }])
  }

  const updateRate = (serviceId: string, value: string) => {
    const customHourlyRate = value === '' ? undefined : Number(value)
    onChange(selected.map((item) =>
      item.serviceId === serviceId
        ? { serviceId, ...(customHourlyRate !== undefined ? { customHourlyRate } : {}) }
        : item,
    ))
  }

  return (
    <div className="service-selector">
      {services.map((service) => {
        const selection = selectedById.get(service.id)
        return (
          <div className="service-option" key={service.id}>
            <label className="service-option__toggle">
              <input type="checkbox" disabled={disabled} checked={Boolean(selection)} onChange={() => toggle(service.id)} />
              <span><strong>{service.name}</strong><small>{service.description ?? 'Family-support service'}</small></span>
            </label>
            {selection ? <label className="service-rate">Custom hourly rate (optional)<input aria-label={`Custom hourly rate for ${service.name}`} type="number" min="0.01" step="0.01" disabled={disabled} value={selection.customHourlyRate ?? ''} onChange={(event) => updateRate(service.id, event.target.value)} placeholder="Use general rate" /></label> : null}
          </div>
        )
      })}
    </div>
  )
}
