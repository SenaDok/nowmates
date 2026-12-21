import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import * as interestsService from '../services/interests'
import type { Me } from '../services/types'
import { AuthContext } from '../state/authContext'
import { Interests } from './Interests'

vi.mock('../services/interests', () => ({ listInterests: vi.fn(), setMyInterests: vi.fn() }))

const list = ['a', 'b', 'c', 'd'].map((x) => ({ id: x, slug: x, name: `Int ${x}` }))
const ME: Me = { id: 'me', email: 'a@b.c', displayName: 'Lena', notificationsPaused: false, interests: list.slice(0, 3) }

describe('Interests', () => {
  beforeEach(() => {
    vi.mocked(interestsService.listInterests).mockReset().mockResolvedValue(list)
    vi.mocked(interestsService.setMyInterests).mockReset().mockResolvedValue(ME)
  })

  it('needs at least the minimum, then saves', async () => {
    const user = userEvent.setup()
    const refresh = vi.fn().mockResolvedValue(undefined)
    render(
      <AuthContext value={{ status: 'signedIn', user: ME, sessionExpired: false, login: vi.fn(), refresh, logout: vi.fn(), retry: vi.fn() }}>
        <MemoryRouter initialEntries={['/interests']}>
          <Routes>
            <Route path="/interests" element={<Interests />} />
            <Route path="/profile" element={<p>profile page</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext>,
    )
    await user.click(await screen.findByLabelText('Int a'))
    expect(screen.getByRole('button', { name: copy.interestsPage.save })).toBeDisabled()

    await user.click(screen.getByLabelText('Int d'))
    await user.click(screen.getByRole('button', { name: copy.interestsPage.save }))
    expect(interestsService.setMyInterests).toHaveBeenCalledWith(['b', 'c', 'd'])
    expect(await screen.findByText('profile page')).toBeInTheDocument()
  })
})
