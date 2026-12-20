import { Navigate, Outlet, useLocation } from 'react-router'
import { copy } from '../config/copy'
import { useAuth } from '../state/authContext'
import { Button } from './Button'
import { Spinner } from './Spinner'

/** Only lets signed-in users through. Others go to /login and come back here afterwards. */
export function ProtectedRoute() {
  const { status, retry } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="center-state">
        <Spinner size="large" label={copy.common.loading} />
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="center-state">
        <div className="stack">
          <h1>{copy.common.offlineTitle}</h1>
          <p className="muted">{copy.common.offlineText}</p>
          <Button onClick={retry}>{copy.common.retry}</Button>
        </div>
      </div>
    )
  }

  if (status === 'signedOut') {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
