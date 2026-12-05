const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api'

export type ApiOptions = RequestInit & {
  body?: BodyInit | null
}

interface ApiErrorPayload {
  success?: boolean
  message?: string
  error?: {
    code?: string
    message?: string
    details?: unknown
  }
}

export async function apiClient<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body !== undefined && options.body !== null
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...options.headers,
    },
  })

  if (response.status === 204) return undefined as T

  const data = (await response.json().catch(() => ({}))) as ApiErrorPayload & Partial<T>

  if (!response.ok) {
    throw new Error(data.error?.message ?? data.message ?? 'The request could not be completed.')
  }

  return data as T
}

export const apiRequest = apiClient
