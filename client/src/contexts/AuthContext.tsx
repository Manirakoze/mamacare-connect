import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  refreshSession,
  register as registerRequest,
} from '../api/auth-api'
import type { AuthUser } from '../types/auth'
import { AuthContext, type AuthContextValue } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true

    void queryClient.fetchQuery({
      queryKey: ['auth', 'current-user'],
      queryFn: async () => {
        try {
          return await getCurrentUser()
        } catch {
          return refreshSession()
        }
      },
      staleTime: Infinity,
    })
      .then((session) => {
        if (active) setUser(session.user)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      async login(input) {
        const response = await loginRequest(input)
        setUser(response.user)
        return response.user
      },
      async register(input) {
        const response = await registerRequest(input)
        setUser(response.user)
        return response.user
      },
      async logout() {
        try {
          await logoutRequest()
        } finally {
          setUser(null)
          queryClient.clear()
        }
      },
    }),
    [isLoading, queryClient, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
