import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import { ApiError } from '../services/apiClient'
import * as authService from '../services/auth'
import { AuthProvider } from '../state/AuthProvider'
import { Login } from './Login'

vi.mock('../services/auth', () => ({
  hasSession: vi.fn(() => false),
  login: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}))

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/home" element={<p>Home screen</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup()
  if (email) await user.type(screen.getByLabelText(copy.login.email), email)
  if (password) await user.type(screen.getByLabelText(copy.login.password), password)
  await user.click(screen.getByRole('button', { name: copy.login.submit }))
}

describe('Login screen', () => {
  beforeEach(() => {
    vi.mocked(authService.login).mockReset()
    vi.mocked(authService.getMe).mockReset()
  })

  it('checks the fields before calling the API', async () => {
    renderLogin()
    await fillAndSubmit('not-an-email', '')

    expect(screen.getByText(copy.login.errors.emailInvalid)).toBeInTheDocument()
    expect(screen.getByText(copy.login.errors.passwordRequired)).toBeInTheDocument()
    expect(authService.login).not.toHaveBeenCalled()
  })

  it('shows a friendly message for wrong credentials', async () => {
    vi.mocked(authService.login).mockRejectedValue(
      new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect'),
    )
    renderLogin()
    await fillAndSubmit('sam@example.com', 'wrong-password')

    expect(await screen.findByText(copy.apiErrors.INVALID_CREDENTIALS)).toBeInTheDocument()
  })

  it('shows a message when the server cannot be reached', async () => {
    vi.mocked(authService.login).mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'unreachable'))
    renderLogin()
    await fillAndSubmit('sam@example.com', 'secret123')

    expect(await screen.findByText(copy.apiErrors.NETWORK_ERROR)).toBeInTheDocument()
  })

  it('goes to Home after a successful login', async () => {
    vi.mocked(authService.login).mockResolvedValue({ id: 'u1', email: 'sam@example.com', displayName: 'Sam' })
    vi.mocked(authService.getMe).mockResolvedValue({
      id: 'u1',
      email: 'sam@example.com',
      displayName: 'Sam',
      notificationsPaused: false,
      interests: [],
    })
    renderLogin()
    await fillAndSubmit('sam@example.com', 'secret123')

    expect(await screen.findByText('Home screen')).toBeInTheDocument()
    expect(authService.login).toHaveBeenCalledWith('sam@example.com', 'secret123')
  })
})
