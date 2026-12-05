export type UserRole = 'FAMILY' | 'HELPER' | 'ADMIN'
export type UserStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED'

export interface FamilyProfile {
  kind: 'FAMILY'
  id: string
  city: string | null
  postalCode: string | null
}

export interface HelperProfile {
  kind: 'HELPER'
  id: string
  city: string | null
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
}

export interface AuthUser {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  role: UserRole
  status: UserStatus
  profile: FamilyProfile | HelperProfile | null
}

export interface AuthResponse {
  user: AuthUser
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  firstName: string
  lastName: string
  email: string
  phone?: string
  password: string
  confirmPassword: string
  role: 'FAMILY' | 'HELPER'
}
