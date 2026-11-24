import { NavLink } from 'react-router-dom'

export function Header() {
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
        <NavLink to="/family/dashboard" className={linkClassName}>Family space</NavLink>
        <NavLink to="/helper/dashboard" className={linkClassName}>Helper space</NavLink>
        <NavLink to="/login" className={linkClassName}>Sign in</NavLink>
        <NavLink to="/register" className={linkClassName}>Register</NavLink>
      </nav>
    </header>
  )
}
