import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BusinessRoute, PersonRoute } from '../../components/AccountRoutes'
import { copy } from '../../config/copy'
import { plans } from '../../config/plans'
import * as account from '../../services/account'
import { postDeal } from '../../services/deals'
import { getLocalProfile, saveLocalProfile } from '../../services/localProfile'
import { isPartner, subscribePartner } from '../../services/partner'
import type { Me } from '../../services/types'
import { AuthContext } from '../../state/authContext'
import { BusinessDeal } from './BusinessDeal'
import { BusinessHome } from './BusinessHome'
import { BusinessPartner } from './BusinessPartner'
import { BusinessSettings } from './BusinessSettings'

vi.mock('../../services/account', () => ({ deleteAccount: vi.fn() }))

const t = copy.business
const ME: Me = { id: 'biz', email: 'a@b.c', displayName: 'Café Linde', notificationsPaused: false, interests: [] }

function renderAt(path: string, logout = vi.fn()) {
  render(
    <AuthContext value={{ status: 'signedIn', user: ME, sessionExpired: false, login: vi.fn(), refresh: vi.fn(), logout, retry: vi.fn() }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<BusinessRoute />}>
            <Route path="/business" element={<BusinessHome />} />
            <Route path="/business/partner" element={<BusinessPartner />} />
            <Route path="/business/deal" element={<BusinessDeal />} />
            <Route path="/business/settings" element={<BusinessSettings />} />
          </Route>
          <Route element={<PersonRoute />}>
            <Route path="/home" element={<p>person home</p>} />
          </Route>
          <Route path="/" element={<p>start page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext>,
  )
  return { logout }
}

describe('business pages', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(account.deleteAccount).mockReset().mockResolvedValue()
    saveLocalProfile('biz', { accountType: 'business', category: 'cafe', address: 'Main St 1' })
  })

  it('keeps people out and sends businesses away from person pages', () => {
    localStorage.clear()
    saveLocalProfile('biz', { accountType: 'person', gender: 'other', picture: { kind: 'avatar', avatarId: 'a' }, area: {} })
    renderAt('/business')
    expect(screen.getByText('person home')).toBeInTheDocument()
  })

  it('redirects a business from /home to /business', () => {
    renderAt('/home')
    expect(screen.getByText('Free')).toBeInTheDocument()
  })

  it('home: Free account sees the Partner box, no post button', async () => {
    renderAt('/business')
    expect(screen.getByText(copy.business.badge.free)).toBeInTheDocument()
    expect(screen.getByText(/Main St 1/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: t.postDeal })).not.toBeInTheDocument()
    expect(screen.getByText(t.becomePartnerTitle)).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: t.subscribe(plans.partner.price) }))
    expect(screen.getByRole('button', { name: t.subscribe('$$$') })).toBeInTheDocument()
  })

  it('home: Partner sees the badge, the deals with status chips and the post button', () => {
    subscribePartner('biz')
    const end = new Date()
    end.setDate(end.getDate() + 2)
    const value = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`
    postDeal(ME, { title: 'Free cookie', description: 'x', validUntil: value })
    renderAt('/business')
    expect(screen.getByText(t.badge.partner)).toBeInTheDocument()
    expect(screen.getByText('Free cookie')).toBeInTheDocument()
    expect(screen.getByText(t.status.active)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: t.postDeal })).toHaveAttribute('href', '/business/deal')
  })

  it('partner page: price from config, no card fields, subscribing switches to Partner', async () => {
    renderAt('/business/partner')
    expect(screen.queryByLabelText(/card/i)).not.toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: t.subscribe('$$$') }))
    expect(isPartner('biz')).toBe(true)
    expect(screen.getByText(t.badge.partner)).toBeInTheDocument()
  })

  it('deal page: Free accounts are sent to the Partner page', () => {
    renderAt('/business/deal')
    expect(screen.getByRole('heading', { name: new RegExp(t.partner.title) })).toBeInTheDocument()
  })

  it('deal page: validates, then saves the deal', async () => {
    subscribePartner('biz')
    const user = userEvent.setup()
    renderAt('/business/deal')
    await user.click(screen.getByRole('button', { name: t.deal.submit }))
    expect(screen.getByText(t.deal.errors.titleRequired)).toBeInTheDocument()
    expect(screen.getByText(t.deal.errors.dateRequired)).toBeInTheDocument()

    await user.type(screen.getByLabelText(t.deal.dealTitle), '10% off')
    await user.type(screen.getByLabelText(new RegExp(t.deal.description)), 'For groups')
    const date = new Date()
    date.setDate(date.getDate() + 1)
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    await user.type(screen.getByLabelText(t.deal.validUntil), value)
    await user.click(screen.getByRole('button', { name: t.deal.submit }))
    expect(await screen.findByText('10% off')).toBeInTheDocument()
  })

  it('settings: saves edits; Unsubscribe only for Partners', async () => {
    const user = userEvent.setup()
    renderAt('/business/settings')
    expect(screen.queryByRole('button', { name: t.settings.unsubscribe })).not.toBeInTheDocument()
    const name = screen.getByLabelText(t.settings.name)
    await user.clear(name)
    await user.type(name, 'Linde Bar')
    await user.click(screen.getByRole('button', { name: t.settings.save }))
    expect(screen.getByText(t.settings.saved)).toBeInTheDocument()
    expect(getLocalProfile('biz')).toMatchObject({ name: 'Linde Bar', category: 'cafe' })
  })

  it('settings: Unsubscribe switches back to Free', async () => {
    subscribePartner('biz')
    renderAt('/business/settings')
    await userEvent.setup().click(screen.getByRole('button', { name: t.settings.unsubscribe }))
    expect(isPartner('biz')).toBe(false)
    expect(screen.queryByRole('button', { name: t.settings.unsubscribe })).not.toBeInTheDocument()
  })

  it('settings: logs out and deletes the account with the password', async () => {
    const user = userEvent.setup()
    const { logout } = renderAt('/business/settings')
    await user.click(screen.getByRole('button', { name: copy.settings.deleteAccount }))
    await user.type(screen.getByLabelText(copy.settings.password), 'secret123')
    await user.click(screen.getByRole('button', { name: copy.settings.deleteConfirm }))
    expect(account.deleteAccount).toHaveBeenCalledWith('biz', 'secret123')
    expect(logout).toHaveBeenCalled()
    expect(await screen.findByText('start page')).toBeInTheDocument()
  })
})
