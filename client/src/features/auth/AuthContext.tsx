import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthContextValue } from './auth.context'
import {
  login as loginRequest,
  logout as logoutRequest,
  refreshSession,
  register as registerRequest,
} from './auth.api'
import type { AuthUser } from './auth.types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)

  useEffect(() => {
    let active = true
    void refreshSession()
      .then((session) => {
        if (!active) return
        setUser(session.user)
        setAccessToken(session.accessToken)
      })
      .catch(() => {
        if (active) {
          setUser(null)
          setAccessToken(null)
        }
      })
      .finally(() => {
        if (active) setIsInitializing(false)
      })

    return () => {
      active = false
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      isInitializing,
      async login(input) {
        const session = await loginRequest(input)
        setUser(session.user)
        setAccessToken(session.accessToken)
      },
      async register(input) {
        const session = await registerRequest(input)
        setUser(session.user)
        setAccessToken(session.accessToken)
      },
      async logout() {
        try {
          await logoutRequest()
        } finally {
          setUser(null)
          setAccessToken(null)
        }
      },
    }),
    [accessToken, isInitializing, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
