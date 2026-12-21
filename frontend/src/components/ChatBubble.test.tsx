import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import * as service from '../services/hangouts'
import type { Hangout } from '../services/types'
import { ChatBubble } from './ChatBubble'

vi.mock('../services/hangouts', () => ({ listMyHangouts: vi.fn() }))

const hangout = (id: string, participantCount: number) =>
  ({
    id,
    title: `Hangout ${id}`,
    participantCount,
    expiresAt: new Date(Date.now() + 90 * 60_000 + 30_000).toISOString(),
  }) as Hangout

const renderBubble = () =>
  render(
    <MemoryRouter>
      <ChatBubble />
    </MemoryRouter>,
  )

describe('ChatBubble', () => {
  beforeEach(() => vi.resetAllMocks())

  it('links straight to the chat of the only hangout, counting the others', async () => {
    vi.mocked(service.listMyHangouts).mockResolvedValue([hangout('a', 3)])
    renderBubble()
    const link = await screen.findByRole('link', { name: copy.chatBubble.label(2) })
    expect(link).toHaveAttribute('href', '/hangouts/a/chat')
    expect(link).toHaveTextContent(copy.chatBubble.badge(2))
  })

  it('lets the user pick when there are several', async () => {
    vi.mocked(service.listMyHangouts).mockResolvedValue([hangout('a', 2), hangout('b', 3)])
    renderBubble()
    await userEvent.setup().click(await screen.findByRole('button', { name: copy.chatBubble.label(3) }))
    const link = screen.getByRole('link', { name: new RegExp('Hangout b') })
    expect(link).toHaveAttribute('href', '/hangouts/b/chat')
    expect(link).toHaveTextContent(copy.home.timeLeft(90))
  })

  it('is hidden without an active hangout', () => {
    vi.mocked(service.listMyHangouts).mockResolvedValue([])
    const { container } = renderBubble()
    expect(container).toBeEmptyDOMElement()
  })
})
