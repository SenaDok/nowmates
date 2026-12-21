import { Navigate, Outlet } from 'react-router'
import { homePathFor } from '../services/localProfile'
import { useAuth } from '../state/authContext'

/** Pages for people. Business accounts are sent to their own pages. Used inside ProtectedRoute. */
export function PersonRoute() {
  const { user } = useAuth()
  if (user && homePathFor(user.id) === '/business') return <Navigate to="/business" replace />
  return <Outlet />
}

/** Pages for businesses. People never see them. Used inside ProtectedRoute. */
export function BusinessRoute() {
  const { user } = useAuth()
  if (user && homePathFor(user.id) !== '/business') return <Navigate to="/home" replace />
  return <Outlet />
}
