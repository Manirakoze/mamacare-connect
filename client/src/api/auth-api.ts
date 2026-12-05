import type { AuthResponse, LoginInput, RegisterInput } from '../types/auth'
import { apiRequest } from './api-client'

export function register(input: RegisterInput): Promise<AuthResponse> {
  return apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(input) })
}

export function login(input: LoginInput): Promise<AuthResponse> {
  return apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(input) })
}

export function getCurrentUser(): Promise<AuthResponse> {
  return apiRequest('/auth/me')
}

export function refreshSession(): Promise<AuthResponse> {
  return apiRequest('/auth/refresh', { method: 'POST' })
}

export function logout(): Promise<void> {
  return apiRequest('/auth/logout', { method: 'POST' })
}
