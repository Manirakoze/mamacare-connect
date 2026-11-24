import { clientEnv } from '../lib/env'

export interface HealthResponse {
  status: 'ok'
  service: string
  timestamp: string
}

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(`${clientEnv.VITE_API_BASE_URL}/health`)

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`)
  }

  const payload = (await response.json()) as HealthResponse
  return payload
}
