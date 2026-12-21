import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import * as hangoutsService from '../services/hangouts'
import { saveLocalProfile } from '../services/localProfile'
import { subscribePremium } from '../services/premium'
import type { Hangout, Me } from '../services/types'
import { AuthContext } from '../state/authContext'
import { Profile } from './Profile'

vi.mock('../services/hangouts', () => ({ listMyHistory: vi.fn() }))

const CAFE = { id: 'i-cafe', slug: 'cafe', name: 'Café' }
const ME: Me = { id: 'me', email: 'a@b.c', displayName: 'Lena Smith', notificationsPaused: false, interests: [CAFE] }

const hangout = (over: Partial<Hangout>): Hangout => ({
  id: 'h',
  title: 'Coffee run',
  description: null,
  meetingPoint: 'Müller Café',
  maxParticipants: 4,
  participantCount: 2,
  status: 'ACTIVE',
  createdAt: '2026-11-06T10:00:00Z',
  expiresAt: '2026-11-06T12:00:00Z',
  interest: CAFE,
  host: { id: 'x', displayName: 'X' },
  isHost: false,
  joined: true,
  ...over,
})

const renderPage = () =>
  render(
    <AuthContext
      value={{ status: 'signedIn', user: ME, sessionExpired: false, login: vi.fn(), refresh: vi.fn(), logout: vi.fn(), retry: vi.fn() }}
    >
      <MemoryRouter>
        <Profile />
      </MemoryRouter>
    </AuthContext>,
  )

describe('Profile', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(hangoutsService.listMyHistory).mockReset().mockResolvedValue([])
  })

  it('shows name, profession · area, badge, interests and the empty state', async () => {
    saveLocalProfile('me', {
      accountType: 'person',
      gender: 'female',
      profession: 'Nurse',
      picture: { kind: 'avatar', avatarId: 'x' },
      area: { label: 'Pfarrkirchen' },
    })
    subscribePremium('me')
    renderPage()

    expect(screen.getByRole('heading', { name: /Lena/ })).toHaveTextContent(copy.profile.premiumBadge)
    expect(screen.getByText('Nurse · Pfarrkirchen')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: copy.settings.title })).toHaveAttribute('href', '/settings')
    expect(screen.getByRole('link', { name: copy.profile.edit })).toHaveAttribute('href', '/interests')
    expect(screen.getByText(/Café/)).toBeInTheDocument()
    expect(await screen.findByText(copy.profile.none)).toBeInTheDocument()
  })

  it('has no badge for free accounts, counts joined and posted, and lists hangouts', async () => {
    vi.mocked(hangoutsService.listMyHistory).mockResolvedValue([
      hangout({ id: 'a' }),
      hangout({ id: 'b', title: 'Mine', isHost: true }),
    ])
    renderPage()

    expect(screen.queryByText(copy.profile.premiumBadge)).not.toBeInTheDocument()
    expect(await screen.findByText('Mine')).toBeInTheDocument()
    expect(screen.getAllByText('Müller Café · Nov 6')).toHaveLength(2)
    expect(screen.getByText(copy.profile.stats.joined).previousSibling).toHaveTextContent('1')
    expect(screen.getByText(copy.profile.stats.posted).previousSibling).toHaveTextContent('1')
  })
})
