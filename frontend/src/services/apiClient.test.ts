import { describe, expect, it, vi } from 'vitest'
import { api, ApiError, AUTH_EXPIRED_EVENT } from './apiClient'
import { tokenStorage } from './tokenStorage'

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function sentHeaders(fetchMock: ReturnType<typeof vi.fn>): Record<string, string> {
  return (fetchMock.mock.calls[0][1] as RequestInit).headers as Record<string, string>
}

describe('apiClient', () => {
  it('sends the stored token as a Bearer header', async () => {
    tokenStorage.set('abc123')
    const fetchMock = mockFetch(200, { ok: true })

    await expect(api.get('/me')).resolves.toEqual({ ok: true })
    expect(sentHeaders(fetchMock).Authorization).toBe('Bearer abc123')
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3000/me')
  })

  it('leaves the token out when auth is false', async () => {
    tokenStorage.set('abc123')
    const fetchMock = mockFetch(200, {})

    await api.post('/auth/login', { email: 'a@b.co', password: 'x' }, { auth: false })
    expect(sentHeaders(fetchMock).Authorization).toBeUndefined()
    expect(sentHeaders(fetchMock)['Content-Type']).toBe('application/json')
  })

  it('turns the error body into an ApiError with code and message', async () => {
    mockFetch(409, { error: { code: 'HANGOUT_FULL', message: 'Hangout is full' } })

    const err = await api.post('/hangouts/1/join').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 409, code: 'HANGOUT_FULL', message: 'Hangout is full' })
  })

  it('clears the token and fires the expired event on 401 with a token', async () => {
    tokenStorage.set('old-token')
    mockFetch(401, { error: { code: 'UNAUTHORIZED', message: 'Missing or invalid token' } })
    const onExpired = vi.fn()
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)

    await expect(api.get('/me')).rejects.toMatchObject({ code: 'UNAUTHORIZED' })
    expect(tokenStorage.get()).toBeNull()
    expect(onExpired).toHaveBeenCalledOnce()
    window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  })

  it('does not fire the expired event for a failed login (no token sent)', async () => {
    mockFetch(401, { error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect' } })
    const onExpired = vi.fn()
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)

    await expect(api.post('/auth/login', {}, { auth: false })).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' })
    expect(onExpired).not.toHaveBeenCalled()
    window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  })

  it('reports an unreachable server as NETWORK_ERROR', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(api.get('/interests')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' })
  })

  it('returns undefined for 204 No Content', async () => {
    mockFetch(204, undefined)

    await expect(api.delete('/blocks/1')).resolves.toBeUndefined()
  })
})
