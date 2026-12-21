import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import * as hangoutsService from '../services/hangouts'
import * as interestsService from '../services/interests'
import type { Hangout } from '../services/types'
import { Post } from './Post'

vi.mock('../services/hangouts', () => ({ createHangout: vi.fn() }))
vi.mock('../services/interests', () => ({ listInterests: vi.fn() }))

const t = copy.post

function renderPost() {
  render(
    <MemoryRouter initialEntries={['/post']}>
      <Routes>
        <Route path="/post" element={<Post />} />
        <Route path="/home" element={<p>home page</p>} />
      </Routes>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

async function fillTitleAndCategory(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(t.what), 'Coffee?')
  await user.click(await screen.findByRole('radio', { name: '☕ Café' }))
}

describe('Post', () => {
  beforeEach(() => {
    vi.mocked(interestsService.listInterests).mockResolvedValue([{ id: 'i-cafe', slug: 'cafe', name: 'Café' }])
    vi.mocked(hangoutsService.createHangout).mockReset().mockResolvedValue({} as Hangout)
  })

  it('does not accept a typed place that was not chosen from the list', async () => {
    const user = renderPost()
    await fillTitleAndCategory(user)
    await user.type(screen.getByLabelText(`📍 ${t.place}`), 'My flat')
    await user.click(screen.getByRole('button', { name: t.submit }))

    expect(screen.getByText(t.errors.placeRequired)).toBeInTheDocument()
    expect(hangoutsService.createHangout).not.toHaveBeenCalled()
  })

  it('chooses a place from its map pin', async () => {
    const user = renderPost()
    await user.click(screen.getByTitle('Café Linde'))
    expect(screen.getByText(t.partner)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: t.choosePlace }))

    expect(screen.getByLabelText(`📍 ${t.place}`)).toHaveValue('Café Linde')
    expect(screen.getByTitle('Café Linde')).toHaveClass('place-pin--selected')
  })

  it('highlights the pin of a picked suggestion', async () => {
    const user = renderPost()
    await user.type(screen.getByLabelText(`📍 ${t.place}`), 'olivo')
    await user.click(screen.getByRole('button', { name: '📍 Pizzeria Olivo' }))

    expect(screen.getByTitle('Pizzeria Olivo')).toHaveClass('place-pin--selected')
  })

  it('sends only what the API accepts, with the defaults, then goes home', async () => {
    const user = renderPost()
    await fillTitleAndCategory(user)
    await user.type(screen.getByLabelText(`📍 ${t.place}`), 'linde')
    await user.click(screen.getByRole('button', { name: '📍 Café Linde' }))
    await user.click(screen.getByRole('button', { name: t.submit }))

    expect(await screen.findByText('home page')).toBeInTheDocument()
    expect(hangoutsService.createHangout).toHaveBeenCalledWith({
      interestId: 'i-cafe',
      title: 'Coffee?',
      meetingPoint: 'Café Linde',
      durationMinutes: 60,
      maxParticipants: 4,
      description: undefined,
    })
  })
})
