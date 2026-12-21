import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import { iceBreakerFor } from '../config/icebreakers'
import * as chatService from '../services/chat'
import * as hangoutService from '../services/hangouts'
import type { Hangout, Message } from '../services/types'
import { Chat } from './Chat'

vi.mock('../services/chat', () => ({ listMessages: vi.fn(), openChat: vi.fn() }))
vi.mock('../services/hangouts', () => ({ getHangout: vi.fn() }))
vi.mock('../state/authContext', () => ({ useAuth: () => ({ user: { id: 'me' } }) }))

const t = copy.chat
const send = vi.fn()
let handlers: chatService.ChatHandlers

const HANGOUT: Hangout = {
  id: 'h1',
  title: 'Coffee run',
  description: null,
  meetingPoint: null,
  maxParticipants: 4,
  participantCount: 3,
  status: 'ACTIVE',
  createdAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + 75 * 60_000 + 30_000).toISOString(),
  interest: { id: 'i', slug: 'cafe', name: 'Café' },
  host: { id: 'u-host', displayName: 'Alex Kim' },
  isHost: false,
  joined: true,
}

const message = (id: string, body: string, senderId = 'u-host'): Message => ({
  id,
  hangoutId: 'h1',
  body,
  createdAt: new Date().toISOString(),
  sender: { id: senderId, displayName: 'Alex Kim' },
})

function renderChat(hangout: Partial<Hangout> = {}) {
  vi.mocked(hangoutService.getHangout).mockResolvedValue({ ...HANGOUT, ...hangout })
  render(
    <MemoryRouter initialEntries={['/hangouts/h1/chat']}>
      <Routes>
        <Route path="/hangouts/:id" element={<p>detail page</p>} />
        <Route path="/hangouts/:id/chat" element={<Chat />} />
      </Routes>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('Chat', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(chatService.listMessages).mockResolvedValue([message('m1', 'Oat latte for me')])
    vi.mocked(chatService.openChat).mockImplementation((_id, h) => {
      handlers = h
      return { send, close: vi.fn() }
    })
  })

  it('sends people who have not joined back to the detail page', async () => {
    renderChat({ joined: false })
    expect(await screen.findByText('detail page')).toBeInTheDocument()
    expect(chatService.openChat).not.toHaveBeenCalled()
  })

  it('shows the history and new messages live', async () => {
    renderChat()
    expect(await screen.findByText('Oat latte for me')).toBeInTheDocument()
    expect(screen.getByText(t.subtitle(3, 75))).toBeInTheDocument()
    expect(screen.getByText('Alex')).toBeInTheDocument()
    act(() => handlers.onMessage(message('m2', 'Espresso!')))
    expect(screen.getByText('Espresso!')).toBeInTheDocument()
  })

  it('sends the ice-breaker question and typed messages', async () => {
    const question = iceBreakerFor('Café')
    send.mockImplementation(async (body: string) => message(body, body, 'me'))
    const user = renderChat()
    await user.click(await screen.findByRole('button', { name: t.sendQuestion }))
    expect(send).toHaveBeenCalledWith(question)
    await user.type(screen.getByRole('textbox'), '  Hi there {Enter}')
    expect(send).toHaveBeenLastCalledWith('Hi there')
    expect(screen.getByRole('textbox')).toHaveValue('')
  })

  it('goes back when the chat closes', async () => {
    renderChat()
    await screen.findByText('Oat latte for me')
    act(() => handlers.onClosed())
    expect(screen.getByText('detail page')).toBeInTheDocument()
  })
})
