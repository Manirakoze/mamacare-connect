import { useFieldArray, type UseFormReturn } from 'react-hook-form'
import type { AvailabilityFormValues } from '../../schemas/availability-schema'
import type { DayOfWeek } from '../../types/helper'

const days: DayOfWeek[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']

interface Props {
  form: UseFormReturn<AvailabilityFormValues>
  disabled?: boolean
}

export function AvailabilityEditor({ form, disabled = false }: Props) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'periods' })
  return (
    <div className="availability-list">
      {fields.length === 0 ? <div className="empty-state">No availability periods yet. Add at least one weekly period.</div> : null}
      {fields.map((field, index) => (
        <fieldset className="availability-row" key={field.id}>
          <legend>Availability period {index + 1}</legend>
          <label>Day<select disabled={disabled} {...form.register(`periods.${index}.dayOfWeek`)}>{days.map((day) => <option key={day}>{day}</option>)}</select></label>
          <label>Start time<input disabled={disabled} type="time" {...form.register(`periods.${index}.startTime`)} /></label>
          <label>End time<input disabled={disabled} type="time" {...form.register(`periods.${index}.endTime`)} /></label>
          <button disabled={disabled} type="button" className="button button--secondary" onClick={() => remove(index)} aria-label={`Remove availability period ${index + 1}`}>Remove</button>
          {form.formState.errors.periods?.[index]?.endTime ? <span className="form-error">{form.formState.errors.periods[index]?.endTime?.message}</span> : null}
        </fieldset>
      ))}
      <button disabled={disabled} type="button" className="button button--secondary" onClick={() => append({ dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '17:00' })}>Add availability period</button>
      {form.formState.errors.periods?.message ? <p className="form-error">{form.formState.errors.periods.message}</p> : null}
    </div>
  )
}
