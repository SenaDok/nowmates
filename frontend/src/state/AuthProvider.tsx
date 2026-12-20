import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, AUTH_EXPIRED_EVENT } from '../services/apiClient'
import * as authService from '../services/auth'
import type { Me } from '../services/types'
import { AuthContext, type AuthStatus } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(() => (authService.hasSession() ? 'loading' : 'signedOut'))
  const [user, setUser] = useState<Me | null>(null)
  const [sessionExpired, setSessionExpired] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // Check a stored token once on start (and again on retry)
  useEffect(() => {
    if (!authService.hasSession()) return
    let cancelled = false
    authService
      .getMe()
      .then((me) => {
        if (cancelled) return
        setUser(me)
        setStatus('signedIn')
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) {
          setUser(null)
          setStatus('signedOut')
        } else {
          setStatus('error')
        }
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  // apiClient fires this when any request is rejected with 401
  useEffect(() => {
    const onExpired = () => {
      setUser(null)
      setStatus('signedOut')
      setSessionExpired(true)
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [])

  const refresh = useCallback(async () => {
    const me = await authService.getMe()
    setUser(me)
    setSessionExpired(false)
    setStatus('signedIn')
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      await authService.login(email, password)
      await refresh()
    },
    [refresh],
  )

  const logout = useCallback(() => {
    authService.logout()
    setUser(null)
    setStatus('signedOut')
  }, [])

  const retry = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  const value = useMemo(
    () => ({ status, user, sessionExpired, login, refresh, logout, retry }),
    [status, user, sessionExpired, login, refresh, logout, retry],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
