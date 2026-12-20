import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { copy } from '../config/copy'
import { useAuth } from '../state/authContext'
import { Button } from './Button'
import { buttonClass } from './buttonClass'
import { Logo } from './Logo'
import { NotificationBell } from './NotificationBell'

/** Top bar plus a centered content column. Every screen renders inside <Outlet />. */
export function AppShell() {
  const { status, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <>
      <a className="skip-link" href="#main">
        {copy.nav.skipToContent}
      </a>
      <header className="app-header">
        <div className="app-header__inner">
          <Link to={status === 'signedIn' ? '/home' : '/'} className="wordmark" aria-label={copy.nav.home}>
            <Logo className="wordmark__logo" />
            <span>{copy.appName}</span>
          </Link>
          {status === 'signedIn' && (
            <div className="app-header__actions">
              <NotificationBell />
              <Button variant="ghost" size="small" onClick={handleLogout}>
                {copy.nav.logOut}
              </Button>
            </div>
          )}
          {status === 'signedOut' && pathname !== '/login' && (
            <Link to="/login" className={buttonClass({ variant: 'ghost', size: 'small' })}>
              {copy.nav.logIn}
            </Link>
          )}
        </div>
      </header>
      <main id="main" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  )
}
