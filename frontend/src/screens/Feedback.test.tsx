import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import * as feedbackService from '../services/feedback'
import * as hangoutService from '../services/hangouts'
import type { Hangout } from '../services/types'
import { Feedback } from './Feedback'

vi.mock('../services/feedback', () => ({ sendMet: vi.fn(), saveNoiseRating: vi.fn() }))
vi.mock('../services/hangouts', () => ({ getHangout: vi.fn() }))
vi.mock('../state/authContext', () => ({ useAuth: () => ({ user: { id: 'me' } }) }))

const t = copy.feedback

async function renderPage() {
  vi.mocked(hangoutService.getHangout).mockResolvedValue({
    id: 'h1',
    title: 'Coffee run',
    meetingPoint: 'Café Anna',
  } as Hangout)
  render(
    <MemoryRouter initialEntries={['/hangouts/h1/feedback']}>
      <Routes>
        <Route path="/home" element={<p>home page</p>} />
        <Route path="/hangouts/:id/feedback" element={<Feedback />} />
      </Routes>
    </MemoryRouter>,
  )
  await screen.findByText(t.done('Coffee run'))
  return userEvent.setup()
}

describe('Feedback', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(feedbackService.sendMet).mockResolvedValue()
  })

  it('sends "I was there", saves the noise rating and goes home', async () => {
    const user = await renderPage()
    const yes = screen.getByRole('button', { name: t.wasThere })
    await user.click(yes)
    expect(feedbackService.sendMet).toHaveBeenCalledWith('h1')
    expect(yes).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: t.noise.QUIET }))
    await user.click(screen.getByRole('button', { name: t.finish }))
    expect(feedbackService.saveNoiseRating).toHaveBeenCalledWith('me', 'h1', 'Café Anna', 'QUIET')
    expect(screen.getByText('home page')).toBeInTheDocument()
  })

  it('lets the user finish without answering', async () => {
    const user = await renderPage()
    await user.click(screen.getByRole('button', { name: t.finish }))
    expect(feedbackService.sendMet).not.toHaveBeenCalled()
    expect(feedbackService.saveNoiseRating).not.toHaveBeenCalled()
    expect(screen.getByText('home page')).toBeInTheDocument()
  })
})
