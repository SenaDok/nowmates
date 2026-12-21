import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import { plans } from '../config/plans'
import { isPremium } from '../services/premium'
import { Premium } from './Premium'

vi.mock('../state/authContext', () => ({ useAuth: () => ({ user: { id: 'me' } }) }))

describe('Premium', () => {
  beforeEach(() => localStorage.clear())

  it('switches the account to Premium and goes back to the deals', async () => {
    render(
      <MemoryRouter initialEntries={['/premium']}>
        <Routes>
          <Route path="/premium" element={<Premium />} />
          <Route path="/deals" element={<p>deals page</p>} />
        </Routes>
      </MemoryRouter>,
    )
    expect(plans.premium.price).toBe('$$$')
    expect(isPremium('me')).toBe(false)

    await userEvent.setup().click(screen.getByRole('button', { name: copy.premium.subscribe('$$$') }))
    expect(isPremium('me')).toBe(true)
    expect(screen.getByText('deals page')).toBeInTheDocument()
  })
})
