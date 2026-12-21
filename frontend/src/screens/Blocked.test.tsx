import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import * as safety from '../services/safety'
import { Blocked } from './Blocked'

vi.mock('../services/safety', () => ({ listBlocked: vi.fn(), unblockUser: vi.fn() }))

const t = copy.blocked
const renderPage = () =>
  render(
    <MemoryRouter>
      <Blocked />
    </MemoryRouter>,
  )

describe('Blocked', () => {
  beforeEach(() => {
    vi.mocked(safety.listBlocked).mockReset()
    vi.mocked(safety.unblockUser).mockReset().mockResolvedValue(undefined)
  })

  it('lists blocked users and unblocks one', async () => {
    vi.mocked(safety.listBlocked).mockResolvedValue([{ id: 'u1', displayName: 'Mia', blockedAt: '2026-12-01T10:00:00Z' }])
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: t.unblock }))
    expect(safety.unblockUser).toHaveBeenCalledWith('u1')
    expect(await screen.findByText(t.empty)).toBeInTheDocument()
    expect(screen.queryByText('Mia')).not.toBeInTheDocument()
  })

  it('shows the empty state and how to block', async () => {
    vi.mocked(safety.listBlocked).mockResolvedValue([])
    renderPage()
    expect(await screen.findByText(t.empty)).toBeInTheDocument()
    expect(screen.getByText(t.howTo)).toBeInTheDocument()
  })
})
