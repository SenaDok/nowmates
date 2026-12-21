import { Link, Navigate } from 'react-router'
import { Spinner } from '../components/Spinner'
import { copy } from '../config/copy'
import { useAuth } from '../state/authContext'
import './Landing.css'

export function Landing() {
  const { status } = useAuth()
  const t = copy.landing
  const { person, business } = copy.accountTypes

  if (status === 'signedIn') return <Navigate to="/home" replace />

  return (
    <main className="landing">
      {status === 'loading' ? (
        <Spinner size="large" label={copy.common.loading} />
      ) : (
        <div className="landing__column">
          <div className="landing__brand">
            <div className="landing__logo" aria-hidden="true">
              {t.logoEmoji}
            </div>
            <h1 className="landing__name">{copy.appName}</h1>
          </div>

          <div className="landing__choices">
            <Link to="/signup" className="landing__choice landing__choice--primary">
              <span className="landing__choice-icon" aria-hidden="true">
                {person.icon}
              </span>
              {person.label}
            </Link>
            <Link to="/signup?type=business" className="landing__choice">
              <span className="landing__choice-icon" aria-hidden="true">
                {business.icon}
              </span>
              {business.label}
            </Link>
          </div>

          <Link to="/login" className="landing__login">
            {t.loginCta}
          </Link>
        </div>
      )}
    </main>
  )
}
