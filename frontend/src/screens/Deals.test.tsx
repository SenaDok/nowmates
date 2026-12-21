import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import { subscribePremium } from '../services/premium'
import { Deals } from './Deals'

vi.mock('../state/authContext', () => ({ useAuth: () => ({ user: { id: 'me' } }) }))

const t = copy.deals

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/deals']}>
      <Routes>
        <Route path="/deals" element={<Deals />} />
        <Route path="/premium" element={<p>premium page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

/** Fakes only the date, so promises and user events keep working */
const at = (hour: number) => vi.setSystemTime(new Date(2026, 0, 5, hour, 30))

describe('Deals', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers({ toFake: ['Date'] })
    at(12)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows free users only the upgrade box', async () => {
    renderPage()
    expect(screen.getByText(t.lockedText)).toBeInTheDocument()
    expect(screen.queryByText('Müller Café')).not.toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: t.upgrade }))
    expect(screen.getByText('premium page')).toBeInTheDocument()
  })

  it('shows Premium users the active deals', async () => {
    subscribePremium('me')
    renderPage()
    expect(await screen.findByText(t.active(3))).toBeInTheDocument()
    expect(screen.getByText(t.badge)).toBeInTheDocument()
    expect(screen.getByText(t.validUntil('6:00 PM'))).toBeInTheDocument()
    expect(screen.getAllByText(t.status.active)).toHaveLength(3)
  })

  it('hides expired deals and marks the ones ending soon', async () => {
    at(19)
    subscribePremium('me')
    renderPage()
    expect(await screen.findByText(t.active(2))).toBeInTheDocument()
    expect(screen.queryByText('Müller Café')).not.toBeInTheDocument()
    expect(screen.getAllByText(t.status.endsSoon)).toHaveLength(2)
  })
})
