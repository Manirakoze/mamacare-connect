import { z } from 'zod'

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour HH:mm format.')
export const availabilityPeriodSchema = z.object({
  dayOfWeek: z.enum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']),
  startTime: time,
  endTime: time,
}).refine((value) => value.startTime < value.endTime, { message: 'End time must be after start time.' })

export const availabilitySchema = z.object({
  periods: z.array(availabilityPeriodSchema).min(1, 'Add at least one availability period.').max(28),
}).superRefine(({ periods }, context) => {
  for (let index = 0; index < periods.length; index += 1) {
    for (let other = index + 1; other < periods.length; other += 1) {
      if (
        periods[index]?.dayOfWeek === periods[other]?.dayOfWeek &&
        periods[index]!.startTime < periods[other]!.endTime &&
        periods[other]!.startTime < periods[index]!.endTime
      ) {
        context.addIssue({ code: 'custom', message: 'Availability periods cannot overlap.' })
        return
      }
    }
  }
})
export type AvailabilityFormValues = z.infer<typeof availabilitySchema>
