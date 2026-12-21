import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import { plans } from '../config/plans'
import * as account from '../services/account'
import { ApiError } from '../services/apiClient'
import { isPremium, subscribePremium } from '../services/premium'
import type { Me } from '../services/types'
import { AuthContext } from '../state/authContext'
import { ThemeContext } from '../state/themeContext'
import { Settings } from './Settings'

vi.mock('../services/account', () => ({ setNotificationsPaused: vi.fn(), deleteAccount: vi.fn() }))

const t = copy.settings
const ME: Me = { id: 'me', email: 'a@b.c', displayName: 'Lena', notificationsPaused: false, interests: [] }

function renderPage() {
  const logout = vi.fn()
  const refresh = vi.fn().mockResolvedValue(undefined)
  const setPreference = vi.fn()
  render(
    <AuthContext value={{ status: 'signedIn', user: ME, sessionExpired: false, login: vi.fn(), refresh, logout, retry: vi.fn() }}>
      <ThemeContext value={{ preference: 'system', resolved: 'light', setPreference }}>
        <MemoryRouter initialEntries={['/settings']}>
          <Routes>
            <Route path="/settings" element={<Settings />} />
            <Route path="/" element={<p>start page</p>} />
          </Routes>
        </MemoryRouter>
      </ThemeContext>
    </AuthContext>,
  )
  return { logout, refresh, setPreference }
}

describe('Settings', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(account.setNotificationsPaused).mockReset().mockResolvedValue(ME)
    vi.mocked(account.deleteAccount).mockReset().mockResolvedValue()
  })

  it('links to the other pages', () => {
    renderPage()
    expect(screen.getByRole('link', { name: t.editInterests })).toHaveAttribute('href', '/interests')
    expect(screen.getByRole('link', { name: t.report })).toHaveAttribute('href', '/report')
    expect(screen.getByRole('link', { name: t.block })).toHaveAttribute('href', '/blocked')
    expect(screen.getByRole('link', { name: t.help })).toHaveAttribute('href', '/help')
    expect(screen.getByRole('link', { name: t.privacy })).toHaveAttribute('href', '/privacy')
  })

  it('offers the upgrade with the price from config for free accounts', () => {
    renderPage()
    expect(screen.getByRole('link', { name: t.upgrade(plans.premium.price) })).toHaveAttribute('href', '/premium')
    expect(screen.queryByRole('button', { name: t.unsubscribe })).not.toBeInTheDocument()
  })

  it('offers Unsubscribe to Premium accounts and switches Premium off', async () => {
    subscribePremium('me')
    renderPage()
    expect(screen.queryByRole('link', { name: /Upgrade/ })).not.toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: t.unsubscribe }))
    expect(isPremium('me')).toBe(false)
    expect(screen.getByRole('link', { name: t.upgrade(plans.premium.price) })).toBeInTheDocument()
  })

  it('changes the theme and pauses notifications through the API', async () => {
    const user = userEvent.setup()
    const { setPreference, refresh } = renderPage()
    await user.click(screen.getByRole('radio', { name: t.themes.dark }))
    expect(setPreference).toHaveBeenCalledWith('dark')

    await user.click(screen.getByRole('switch', { name: t.pause }))
    expect(account.setNotificationsPaused).toHaveBeenCalledWith(true)
    expect(refresh).toHaveBeenCalled()
  })

  it('logs out', async () => {
    const { logout } = renderPage()
    await userEvent.setup().click(screen.getByRole('button', { name: t.logOut }))
    expect(logout).toHaveBeenCalled()
    expect(screen.getByText('start page')).toBeInTheDocument()
  })

  it('asks for the password before deleting the account', async () => {
    const user = userEvent.setup()
    const { logout } = renderPage()
    await user.click(screen.getByRole('button', { name: t.deleteAccount }))
    expect(account.deleteAccount).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(t.password), 'secret12')
    await user.click(screen.getByRole('button', { name: t.deleteConfirm }))
    expect(account.deleteAccount).toHaveBeenCalledWith('me', 'secret12')
    expect(logout).toHaveBeenCalled()
  })

  it('shows an error and stays when the password is wrong', async () => {
    vi.mocked(account.deleteAccount).mockRejectedValue(new ApiError(403, 'INVALID_PASSWORD', 'x'))
    const user = userEvent.setup()
    const { logout } = renderPage()
    await user.click(screen.getByRole('button', { name: t.deleteAccount }))
    await user.type(screen.getByLabelText(t.password), 'nope')
    await user.click(screen.getByRole('button', { name: t.deleteConfirm }))
    expect(await screen.findByRole('alert')).toHaveTextContent(copy.apiErrors.INVALID_PASSWORD)
    expect(logout).not.toHaveBeenCalled()
  })
})
