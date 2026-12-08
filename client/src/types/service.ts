export interface Service {
  id: string
  name: string
  slug: string
  description: string | null
}

export interface HelperServiceSelection {
  serviceId: string
  customHourlyRate?: number
}
