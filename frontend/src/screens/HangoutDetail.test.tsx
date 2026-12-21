import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import { ApiError } from '../services/apiClient'
import * as service from '../services/hangouts'
import type { Hangout } from '../services/types'
import { HangoutDetail } from './HangoutDetail'

vi.mock('../services/hangouts', () => ({
  getHangout: vi.fn(),
  listParticipants: vi.fn(),
  joinHangout: vi.fn(),
  leaveHangout: vi.fn(),
  reportHangout: vi.fn(),
  blockUser: vi.fn(),
}))

const t = copy.detail

const HANGOUT: Hangout = {
  id: 'h1',
  title: 'Coffee chat',
  description: null,
  meetingPoint: 'Café Linde',
  maxParticipants: 4,
  participantCount: 1,
  status: 'ACTIVE',
  createdAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + 90 * 60_000 + 30_000).toISOString(),
  interest: { id: 'i', slug: 'cafe', name: 'Café' },
  host: { id: 'u-host', displayName: 'Alex Kim', profession: 'Nurse' },
  isHost: false,
  joined: false,
}

function renderDetail(hangout: Partial<Hangout> = {}) {
  vi.mocked(service.getHangout).mockResolvedValue({ ...HANGOUT, ...hangout })
  render(
    <MemoryRouter initialEntries={['/hangouts/h1']}>
      <Routes>
        <Route path="/hangouts/:id" element={<HangoutDetail />} />
        <Route path="/home" element={<p>home page</p>} />
      </Routes>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('HangoutDetail', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(service.listParticipants).mockResolvedValue([
      { id: 'u-host', displayName: 'Alex Kim', joinedAt: '' },
      { id: 'me', displayName: 'Sam Lee', joinedAt: '' },
    ])
  })

  it('shows the hangout with only the host before joining', async () => {
    renderDetail()
    expect(await screen.findByRole('heading', { name: 'Coffee chat' })).toBeInTheDocument()
    expect(screen.getByText(copy.home.timeLeft(90))).toBeInTheDocument()
    expect(screen.getByText(copy.post.partner)).toBeInTheDocument()
    expect(screen.getByText('Nurse')).toBeInTheDocument()
    expect(screen.getByText(t.spots(1, 4))).toBeInTheDocument()
    expect(service.listParticipants).not.toHaveBeenCalled()
  })

  it('shows the description and a "Not right now" link to Home', async () => {
    const user = renderDetail({ description: 'Very chill, no pressure' })
    expect(await screen.findByRole('heading', { name: t.about })).toBeInTheDocument()
    expect(screen.getByText('Very chill, no pressure')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: t.notNow }))
    expect(screen.getByText('home page')).toBeInTheDocument()
  })

  it('joins, shows everyone and the chat link, then leaves', async () => {
    vi.mocked(service.joinHangout).mockResolvedValue({ ...HANGOUT, joined: true, participantCount: 2 })
    vi.mocked(service.leaveHangout).mockResolvedValue(HANGOUT)
    const user = renderDetail()

    await user.click(await screen.findByRole('button', { name: t.join }))
    expect(await screen.findByText('Sam')).toBeInTheDocument()
    expect(screen.getByText(copy.home.joined)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: t.openChat })).toHaveAttribute('href', '/hangouts/h1/chat')

    await user.click(screen.getByRole('button', { name: t.leave }))
    expect(await screen.findByRole('button', { name: t.join })).toBeInTheDocument()
    expect(screen.queryByText('Sam')).not.toBeInTheDocument()
  })

  it('disables the button when full', async () => {
    renderDetail({ participantCount: 4 })
    expect(await screen.findByRole('button', { name: t.full })).toBeDisabled()
  })

  it('gives the host the chat link, but no join button or menu', async () => {
    renderDetail({ isHost: true, joined: true })
    await screen.findByText('Sam')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: t.openChat })).toHaveAttribute('href', '/hangouts/h1/chat')
  })

  it('sends a report once the reason is long enough', async () => {
    const user = renderDetail()
    await user.click(await screen.findByRole('button', { name: t.more }))
    await user.click(screen.getByRole('button', { name: t.report }))
    const send = screen.getByRole('button', { name: t.send })
    await user.type(screen.getByRole('textbox'), 'bad')
    expect(send).toBeDisabled()
    await user.type(screen.getByRole('textbox'), ' title')
    await user.click(send)
    expect(service.reportHangout).toHaveBeenCalledWith('h1', 'bad title')
    expect(await screen.findByText(t.reportSent)).toBeInTheDocument()
  })

  it('blocks the host after confirming and goes home', async () => {
    const user = renderDetail()
    await user.click(await screen.findByRole('button', { name: t.more }))
    await user.click(screen.getByRole('button', { name: t.blockHost }))
    expect(service.blockUser).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: t.block }))
    expect(service.blockUser).toHaveBeenCalledWith('u-host')
    expect(await screen.findByText('home page')).toBeInTheDocument()
  })

  it('shows the error state with a retry', async () => {
    vi.mocked(service.getHangout).mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'x'))
    const user = renderDetail()
    await user.click(await screen.findByRole('button', { name: copy.common.retry }))
    expect(await screen.findByRole('heading', { name: 'Coffee chat' })).toBeInTheDocument()
  })
})
