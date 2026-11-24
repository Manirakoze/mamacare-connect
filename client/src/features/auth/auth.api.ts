import { clientEnv } from '../../lib/env'
import type { AuthResponse, AuthUser, LoginInput, RegisterInput } from './auth.types'

interface ApiErrorPayload {
  error?: {
    message?: string
  }
}

async function parseAuthResponse(response: Response): Promise<AuthResponse> {
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as ApiErrorPayload
    throw new Error(payload.error?.message ?? 'Authentication request failed.')
  }

  return (await response.json()) as AuthResponse
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  return parseAuthResponse(
    await fetch(`${clientEnv.VITE_API_BASE_URL}/auth/register`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  return parseAuthResponse(
    await fetch(`${clientEnv.VITE_API_BASE_URL}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}

export async function refreshSession(): Promise<AuthResponse> {
  return parseAuthResponse(
    await fetch(`${clientEnv.VITE_API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    }),
  )
}

export async function logout(): Promise<void> {
  const response = await fetch(`${clientEnv.VITE_API_BASE_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  })
  if (!response.ok) {
    throw new Error('Unable to sign out. Please try again.')
  }
}

export async function fetchCurrentUser(accessToken: string): Promise<AuthUser> {
  const response = await fetch(`${clientEnv.VITE_API_BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!response.ok) {
    throw new Error('Unable to load your account.')
  }

  const payload = (await response.json()) as { user: AuthUser }
  return payload.user
}
