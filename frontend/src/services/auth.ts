import { api } from './apiClient'
import { tokenStorage } from './tokenStorage'
import type { AuthResponse, Me, User } from './types'

export function hasSession(): boolean {
  return tokenStorage.get() !== null
}

/** Logs in and stores the token. Throws ApiError (e.g. INVALID_CREDENTIALS, RATE_LIMITED). */
export async function login(email: string, password: string): Promise<User> {
  const res = await api.post<AuthResponse>('/auth/login', { email: email.trim(), password }, { auth: false })
  tokenStorage.set(res.token)
  return res.user
}

/** Creates an account and stores the token. Throws ApiError (e.g. EMAIL_TAKEN, RATE_LIMITED, VALIDATION_ERROR). */
export async function register(email: string, password: string, displayName: string): Promise<User> {
  const res = await api.post<AuthResponse>(
    '/auth/register',
    { email: email.trim(), password, displayName: displayName.trim() },
    { auth: false },
  )
  tokenStorage.set(res.token)
  return res.user
}

/** JWTs can't be revoked server-side, so logging out just forgets the token. */
export function logout(): void {
  tokenStorage.clear()
}

export function getMe(): Promise<Me> {
  return api.get<Me>('/me')
}
