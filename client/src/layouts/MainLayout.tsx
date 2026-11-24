import { Outlet } from 'react-router-dom'
import { Header } from '../components/Header'

export function MainLayout() {
  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Header />
      <main id="main-content" className="site-main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <p>Non-medical family and household support, built around trust.</p>
        <p>© MamaCare Connect</p>
      </footer>
    </div>
  )
}
