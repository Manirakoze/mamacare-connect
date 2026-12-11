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

export class ApiError extends Error {
  readonly status: number
  readonly code: string | undefined

  constructor(status: number, message: string, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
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
    throw new ApiError(
      response.status,
      data.error?.message ?? data.message ?? 'The request could not be completed.',
      data.error?.code,
    )
  }

  return data as T
}

export const apiRequest = apiClient
