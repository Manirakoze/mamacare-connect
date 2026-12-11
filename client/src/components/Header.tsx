import { NavLink } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import type { UserRole } from '../types/auth'
import { NotificationMenu } from './notifications/NotificationMenu'

function dashboardPath(role: UserRole): string {
  if (role === 'ADMIN') return '/admin/dashboard'
  if (role === 'HELPER') return '/helper/dashboard'
  return '/family/dashboard'
}

export function Header() {
  const { user, logout } = useAuth()
  const linkClassName = ({ isActive }: { isActive: boolean }): string =>
    isActive ? 'nav-link nav-link--active' : 'nav-link'

  return (
    <header className="site-header">
      <NavLink className="brand" to="/" aria-label="MamaCare Connect home">
        <span className="brand-mark" aria-hidden="true">M</span>
        <span><strong>MamaCare Connect</strong><small>Practical care, trusted people</small></span>
      </NavLink>
      <nav className="main-nav" aria-label="Main navigation">
        <NavLink to="/" className={linkClassName} end>Home</NavLink>
        {user ? (
          <>
            <NavLink to={dashboardPath(user.role)} className={linkClassName}>
              {user.role === 'ADMIN' ? 'Admin' : user.role === 'HELPER' ? 'Helper' : 'Family'} dashboard
            </NavLink>
            {user.role === 'ADMIN' ? <><NavLink to="/admin/incidents" className={linkClassName}>Incidents</NavLink><NavLink to="/admin/disputes" className={linkClassName}>Disputes</NavLink></> : <><NavLink to="/incidents" className={linkClassName}>Incidents</NavLink><NavLink to="/disputes" className={linkClassName}>Disputes</NavLink></>}
            <NotificationMenu />
            <button type="button" onClick={() => void logout()} className="nav-link">
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className={linkClassName}>Sign in</NavLink>
            <NavLink to="/register" className={linkClassName}>Register</NavLink>
          </>
        )}
      </nav>
    </header>
  )
}
