import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import * as feedbackService from '../services/feedback'
import * as notificationService from '../services/notifications'
import type { AppNotification } from '../services/types'
import { Notifications } from './Notifications'

vi.mock('../services/feedback', () => ({ listPendingFeedback: vi.fn() }))
vi.mock('../services/notifications', () => ({ listNotifications: vi.fn(), markAllRead: vi.fn() }))

const t = copy.notifications
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000 - 1000).toISOString()
const interest = { id: 'i', slug: 'cafe', name: 'Café' }

const notification = (id: string, over: Partial<AppNotification> = {}): AppNotification => ({
  id,
  type: 'NEW_HANGOUT',
  createdAt: ago(2),
  readAt: null,
  hangout: { id: 'h1', title: 'Coffee run', participantCount: 2, interest, host: { id: 'u', displayName: 'Lena S' } },
  ...over,
})

const renderPage = () =>
  render(
    <MemoryRouter>
      <Notifications />
    </MemoryRouter>,
  )

describe('Notifications', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(notificationService.listNotifications).mockResolvedValue([])
    vi.mocked(notificationService.markAllRead).mockResolvedValue()
    vi.mocked(feedbackService.listPendingFeedback).mockResolvedValue([])
  })

  it('lists notifications, highlights unread ones and marks them read', async () => {
    vi.mocked(notificationService.listNotifications).mockResolvedValue([
      notification('n1'),
      notification('n2', { type: 'PARTICIPANT_JOINED', readAt: ago(1), createdAt: ago(25 * 60) }),
    ])
    renderPage()

    const unread = await screen.findByRole('link', { name: new RegExp(t.newHangout) })
    expect(unread).toHaveClass('notifs__item--unread')
    expect(unread).toHaveAttribute('href', '/hangouts/h1')
    expect(unread).toHaveTextContent(t.newHangoutText('Lena', 'Coffee run', 2))
    expect(unread).toHaveTextContent(copy.timeAgo.minutes(2))
    const read = screen.getByRole('link', { name: new RegExp(t.joined) })
    expect(read).not.toHaveClass('notifs__item--unread')
    expect(read).toHaveTextContent(copy.timeAgo.yesterday)
    expect(notificationService.markAllRead).toHaveBeenCalled()
  })

  it('links ended hangouts to the feedback page', async () => {
    vi.mocked(feedbackService.listPendingFeedback).mockResolvedValue([
      { id: 'h9', title: 'walk', expiresAt: ago(120), interest },
    ])
    renderPage()

    const item = await screen.findByRole('link', { name: new RegExp(t.ended('walk')) })
    expect(item).toHaveAttribute('href', '/hangouts/h9/feedback')
    expect(item).toHaveTextContent(t.endedText)
  })

  it('says when there is nothing', async () => {
    renderPage()
    expect(await screen.findByText(t.empty)).toBeInTheDocument()
  })
})
