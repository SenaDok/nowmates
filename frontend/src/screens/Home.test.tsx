import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import { ApiError } from '../services/apiClient'
import * as hangoutsService from '../services/hangouts'
import type { Hangout, Me } from '../services/types'
import { AuthContext, type AuthContextValue } from '../state/authContext'
import { Home } from './Home'

vi.mock('../services/hangouts', () => ({
  listHangouts: vi.fn(),
  joinHangout: vi.fn(),
}))

const CAFE = { id: 'i-cafe', slug: 'cafe', name: 'Café' }
const WALK = { id: 'i-walk', slug: 'walk', name: 'Walk' }
const GAMING = { id: 'i-gaming', slug: 'gaming', name: 'Gaming' }

const ME: Me = {
  id: 'me',
  email: 'sam@example.com',
  displayName: 'Sam Lee',
  notificationsPaused: false,
  interests: [CAFE, WALK],
}

function hangout(overrides: Partial<Hangout>): Hangout {
  return {
    id: 'h',
    title: 'Hangout',
    description: null,
    meetingPoint: null,
    maxParticipants: 4,
    participantCount: 1,
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 90 * 60_000 + 30_000).toISOString(),
    interest: CAFE,
    host: { id: 'other', displayName: 'Alex' },
    isHost: false,
    joined: false,
    ...overrides,
  }
}

function renderHome() {
  const auth: AuthContextValue = {
    status: 'signedIn',
    user: ME,
    sessionExpired: false,
    login: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
    retry: vi.fn(),
  }
  render(
    <MemoryRouter>
      <AuthContext value={auth}>
        <Home />
      </AuthContext>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

const cardTitles = () => screen.getAllByRole('article').map((a) => within(a).getByRole('heading').textContent)

describe('Home', () => {
  beforeEach(() => {
    vi.mocked(hangoutsService.listHangouts).mockReset()
    vi.mocked(hangoutsService.joinHangout).mockReset()
  })

  it('greets the user and lists matching interests first', async () => {
    vi.mocked(hangoutsService.listHangouts).mockResolvedValue([
      hangout({ id: 'g', title: 'Board games', interest: GAMING }),
      hangout({ id: 'c', title: 'Coffee chat', interest: CAFE, meetingPoint: 'Café Luna' }),
      hangout({ id: 'w', title: 'Park walk', interest: WALK }),
    ])
    renderHome()

    expect(screen.getByRole('heading', { name: copy.home.greeting('Sam') })).toBeInTheDocument()
    await screen.findAllByRole('article')
    expect(cardTitles()).toEqual(['Coffee chat', 'Park walk', 'Board games'])

    const coffee = screen.getAllByRole('article')[0]
    expect(within(coffee).getByText('Café Luna')).toBeInTheDocument()
    expect(within(coffee).getByText(copy.home.spots(1, 4))).toBeInTheDocument()
    expect(within(coffee).getByText(copy.home.endsIn(90))).toBeInTheDocument()
  })

  it('filters the list with a chip and shows the empty state', async () => {
    vi.mocked(hangoutsService.listHangouts).mockResolvedValue([
      hangout({ id: 'c', title: 'Coffee chat', interest: CAFE }),
      hangout({ id: 'g', title: 'Board games', interest: GAMING }),
    ])
    const user = renderHome()
    await screen.findAllByRole('article')

    await user.click(screen.getByRole('radio', { name: 'Café' }))
    expect(cardTitles()).toEqual(['Coffee chat'])

    await user.click(screen.getByRole('radio', { name: 'Walk' }))
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    expect(screen.getByText(copy.home.emptyText, { exact: false })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: copy.home.emptyCta })).toHaveAttribute('href', '/post')
  })

  it('joins a hangout and shows "You’re in ✓"', async () => {
    const h = hangout({ id: 'c', title: 'Coffee chat' })
    vi.mocked(hangoutsService.listHangouts).mockResolvedValue([h])
    vi.mocked(hangoutsService.joinHangout).mockResolvedValue({ ...h, joined: true, participantCount: 2 })
    const user = renderHome()

    await user.click(await screen.findByRole('button', { name: copy.home.join }))

    expect(hangoutsService.joinHangout).toHaveBeenCalledWith('c')
    expect(await screen.findByRole('button', { name: copy.home.joined })).toBeDisabled()
    expect(screen.getByText(copy.home.spots(2, 4))).toBeInTheDocument()
  })

  it('shows a message when the hangout filled up', async () => {
    vi.mocked(hangoutsService.listHangouts).mockResolvedValue([hangout({ id: 'c' })])
    vi.mocked(hangoutsService.joinHangout).mockRejectedValue(new ApiError(409, 'HANGOUT_FULL', 'full'))
    const user = renderHome()

    await user.click(await screen.findByRole('button', { name: copy.home.join }))
    expect(await screen.findByText(copy.apiErrors.HANGOUT_FULL)).toBeInTheDocument()
  })

  it('hides the button for the host and disables it when full', async () => {
    vi.mocked(hangoutsService.listHangouts).mockResolvedValue([
      hangout({ id: 'mine', title: 'My hangout', isHost: true, joined: true }),
      hangout({ id: 'full', title: 'Full one', participantCount: 4, maxParticipants: 4 }),
    ])
    renderHome()
    const [mine, full] = await screen.findAllByRole('article')

    expect(within(mine).queryByRole('button')).not.toBeInTheDocument()
    expect(within(full).getByRole('button', { name: copy.home.join })).toBeDisabled()
  })

  it('has the List | Map switch and an always-visible Post link', async () => {
    vi.mocked(hangoutsService.listHangouts).mockResolvedValue([])
    const user = renderHome()

    expect(screen.getByRole('link', { name: copy.home.postLabel })).toHaveAttribute('href', '/post')
    await user.click(screen.getByRole('radio', { name: copy.home.map }))
    expect(screen.getByText(copy.home.mapComingSoon)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: copy.home.postLabel })).toBeInTheDocument()
  })
})
