export type UserRole = 'FAMILY' | 'HELPER' | 'ADMIN'

export interface AuthUser {
  id: string
  email: string
  role: UserRole
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED'
}

export interface AuthResponse {
  accessToken: string
  user: AuthUser
}

export interface RegisterInput {
  firstName: string
  lastName: string
  email: string
  phone: string
  password: string
  role: 'FAMILY' | 'HELPER'
}

export interface LoginInput {
  email: string
  password: string
}
