import type { Service } from '../types/service'
import { apiRequest } from './api-client'

export async function getServices(): Promise<Service[]> {
  return (await apiRequest<{ services: Service[] }>('/services')).services
}
