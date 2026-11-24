import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../features/auth/useAuth'

export function AppLayout() {
  const { user, logout } = useAuth()
  const linkClassName = ({ isActive }: { isActive: boolean }): string =>
    isActive
      ? 'rounded-md bg-rose-600 px-3 py-2 text-sm font-semibold text-white'
      : 'rounded-md px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-rose-100'

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-4 sm:px-6 lg:px-8">
      <header className="rounded-xl border border-rose-100 bg-white/85 p-4 shadow-sm backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-rose-600">MamaCare Connect</p>
            <h1 className="text-xl font-bold text-slate-900">Trusted Family Support Platform</h1>
          </div>
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-2">
            <NavLink to="/" className={linkClassName} end>
              Home
            </NavLink>
            {user ? (
              <>
                <NavLink to="/dashboard" className={linkClassName}>Dashboard</NavLink>
                {user.role !== 'ADMIN' ? <NavLink to="/bookings" className={linkClassName}>Bookings</NavLink> : null}
                {user.role === 'FAMILY' || user.role === 'ADMIN' ? (
                  <NavLink to="/marketplace" className={linkClassName}>Find helpers</NavLink>
                ) : null}
                <button type="button" onClick={() => void logout()} className="rounded-md px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-rose-100">Sign out</button>
              </>
            ) : (
              <>
                <NavLink to="/sign-in" className={linkClassName}>Sign in</NavLink>
                <NavLink to="/register" className={linkClassName}>Register</NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="mt-6 flex-1 rounded-xl border border-slate-200 bg-white/90 p-4 shadow-sm sm:p-6">
        <Outlet />
      </main>
    </div>
  )
}
