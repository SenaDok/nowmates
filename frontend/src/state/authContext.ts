import { createContext, useContext } from 'react'
import type { Me } from '../services/types'

/**
 * loading: a stored token is being checked with GET /me.
 * error: the server could not be reached while checking it (the token is kept, so retry can work).
 */
export type AuthStatus = 'loading' | 'signedIn' | 'signedOut' | 'error'

export interface AuthContextValue {
  status: AuthStatus
  user: Me | null
  /** True after the API rejected the stored token, until the next login. */
  sessionExpired: boolean
  login: (email: string, password: string) => Promise<void>
  /** Loads /me with the stored token and marks the user signed in (used right after sign-up). */
  refresh: () => Promise<void>
  logout: () => void
  retry: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}
