import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { copy } from '../config/copy'
import { useAuth } from '../state/authContext'
import { Button } from './Button'
import { buttonClass } from './buttonClass'
import { Logo } from './Logo'

/** Top bar plus a centered content column. Every screen renders inside <Outlet />. */
const TABS = [
  { to: '/home', icon: '🏠', key: 'feed' },
  { to: '/deals', icon: '🏷️', key: 'deals' },
  { to: '/post', icon: '➕', key: 'post' },
  { to: '/profile', icon: '👤', key: 'profile' },
] as const

export function AppShell() {
  const { status, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  // The mockup has no tab bar on these screens
  const hideTabs = /\/(chat|feedback)$|^\/(notifications|premium|settings|interests)$/.test(pathname)
  const showTabs = status === 'signedIn' && pathname !== '/login' && pathname !== '/signup' && !hideTabs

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
      {showTabs && (
        <nav className="tabbar" aria-label={copy.nav.mainLabel}>
          <div className="tabbar__inner">
            {TABS.map((tab) => (
              <NavLink key={tab.to} to={tab.to} className="tabbar__item">
                <span className="tabbar__icon" aria-hidden="true">
                  {tab.icon}
                </span>
                {copy.nav.tabs[tab.key]}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </>
  )
}
