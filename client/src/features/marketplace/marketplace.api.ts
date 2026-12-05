import { clientEnv } from '../../lib/env'
import type { HelperFilters, HelperProfile, HelperSearchResponse, MarketplaceService } from './marketplace.types'

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } }
    throw new Error(payload.error?.message ?? 'Marketplace request failed.')
  }
  return (await response.json()) as T
}

export async function searchHelpers(filters: HelperFilters): Promise<HelperSearchResponse> {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value))
  })
  return readJson(
    await fetch(`${clientEnv.VITE_API_URL}/marketplace/helpers?${params}`, { credentials: 'include' }),
  )
}

export async function fetchHelper(id: string): Promise<HelperProfile> {
  const response = await fetch(`${clientEnv.VITE_API_URL}/marketplace/helpers/${id}`, {
    credentials: 'include',
  })
  const payload = await readJson<{ helper: HelperProfile }>(response)
  return payload.helper
}

export async function fetchServices(): Promise<MarketplaceService[]> {
  const payload = await readJson<{ services: MarketplaceService[] }>(
    await fetch(`${clientEnv.VITE_API_URL}/marketplace/services`),
  )
  return payload.services
}
