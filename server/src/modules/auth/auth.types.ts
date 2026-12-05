import type { UserRole, UserStatus } from '@prisma/client'

export interface AuthUser {
  id: string
  firstName: string
  lastName: string
  email: string
  role: UserRole
  status: UserStatus
}

export interface AuthResult {
  accessToken: string
  refreshToken: string
  user: AuthUser
}

export interface AccessTokenPayload {
  sub: string
  role: UserRole
}

export type SafeProfile =
  | { kind: 'FAMILY'; id: string; city: string | null; postalCode: string | null }
  | {
      kind: 'HELPER'
      id: string
      city: string | null
      approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
    }

export interface CurrentUserResult extends AuthUser {
  phone: string | null
  profile: SafeProfile | null
}
