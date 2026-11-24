import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { UserRole } from './auth.types'
import { useAuth } from './useAuth'

export function ProtectedRoute({ roles }: { roles?: UserRole[] }) {
  const { user, isInitializing } = useAuth()
  const location = useLocation()

  if (isInitializing) {
    return <p className="p-4 text-sm text-slate-600">Restoring your session…</p>
  }
  if (!user) {
    return <Navigate to="/sign-in" replace state={{ from: location }} />
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
