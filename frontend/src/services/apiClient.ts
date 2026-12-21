import { API_URL } from '../config/env'
import { tokenStorage } from './tokenStorage'
import type { ApiErrorBody } from './types'

/** Fired on `window` when the API rejects the stored token. The auth state listens and signs the user out. */
export const AUTH_EXPIRED_EVENT = 'nowmates:auth-expired'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly requestId?: string

  constructor(status: number, code: string, message: string, requestId?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.requestId = requestId
  }
}

export interface RequestOptions {
  /** Send the stored token. Default true. Login and register pass false. */
  auth?: boolean
  signal?: AbortSignal
}

function isErrorBody(data: unknown): data is ApiErrorBody {
  if (typeof data !== 'object' || data === null || !('error' in data)) return false
  const error = (data as { error: unknown }).error
  return typeof error === 'object' && error !== null && 'code' in error && 'message' in error
}

async function request<T>(method: string, path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  const token = options.auth === false ? null : tokenStorage.get()
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: options.signal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError(0, 'NETWORK_ERROR', 'The server could not be reached')
  }

  // Only readable cross-origin if the backend exposes the header via CORS
  const requestId = res.headers.get('X-Request-Id') ?? undefined
  if (res.status === 204) return undefined as T

  const data: unknown = await res.json().catch(() => null)

  if (!res.ok) {
    if (res.status === 401 && token) {
      tokenStorage.clear()
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }
    if (isErrorBody(data)) throw new ApiError(res.status, data.error.code, data.error.message, requestId)
    throw new ApiError(
      res.status,
      res.status >= 500 ? 'INTERNAL_ERROR' : 'UNKNOWN_ERROR',
      res.statusText || 'Request failed',
      requestId,
    )
  }
  return data as T
}

/** The only way the app talks to the backend. Screens use the feature services, never this directly. */
export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('POST', path, body, options),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('PUT', path, body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('PATCH', path, body, options),
  delete: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('DELETE', path, body, options),
}
