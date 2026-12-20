import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import * as notifications from '../services/notifications'
import { NotificationBell } from './NotificationBell'

vi.mock('../services/notifications', () => ({ getUnreadCount: vi.fn() }))

describe('NotificationBell', () => {
  it('shows the unread count from the API and links to /notifications', async () => {
    vi.mocked(notifications.getUnreadCount).mockResolvedValue(3)
    render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>,
    )

    const bell = await screen.findByRole('link', { name: copy.bell.label(3) })
    expect(bell).toHaveAttribute('href', '/notifications')
    expect(bell).toHaveTextContent('3')
  })

  it('shows no badge when nothing is unread', async () => {
    vi.mocked(notifications.getUnreadCount).mockResolvedValue(0)
    render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>,
    )

    const bell = await screen.findByRole('link', { name: copy.bell.label(0) })
    expect(bell).not.toHaveTextContent(/\d/)
  })
})
