import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../config/copy'
import * as safety from '../services/safety'
import type { Me } from '../services/types'
import { AuthContext } from '../state/authContext'
import { Report } from './Report'

vi.mock('../services/safety', () => ({ listReportablePeople: vi.fn(), reportUser: vi.fn() }))

const ME: Me = { id: 'me', email: 'a@b.c', displayName: 'Lena', notificationsPaused: false, interests: [] }
const t = copy.report

const renderPage = () =>
  render(
    <AuthContext value={{ status: 'signedIn', user: ME, sessionExpired: false, login: vi.fn(), refresh: vi.fn(), logout: vi.fn(), retry: vi.fn() }}>
      <MemoryRouter>
        <Report />
      </MemoryRouter>
    </AuthContext>,
  )

describe('Report', () => {
  beforeEach(() => {
    vi.mocked(safety.listReportablePeople).mockReset().mockResolvedValue([{ id: 'u1', displayName: 'Mia' }])
    vi.mocked(safety.reportUser).mockReset().mockResolvedValue(undefined)
  })

  it('needs a person and a reason, then sends reason plus details', async () => {
    const user = userEvent.setup()
    renderPage()
    expect(await screen.findByText(t.note)).toBeInTheDocument()
    const submit = await screen.findByRole("button", { name: t.submit })
    await screen.findByRole('option', { name: 'Mia' })
    expect(submit).toBeDisabled()

    await user.selectOptions(screen.getByLabelText(t.who), 'u1')
    expect(submit).toBeDisabled()
    await user.click(screen.getByLabelText(t.reasons[3].label))
    await user.type(screen.getByLabelText(/Additional details/), 'Rude in chat')
    await user.click(submit)

    expect(safety.reportUser).toHaveBeenCalledWith('u1', `${t.reasons[3].label}: Rude in chat`)
    expect(await screen.findByText(t.sent)).toBeInTheDocument()
  })

  it('sends just the reason when there are no details', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('option', { name: 'Mia' })
    await user.selectOptions(screen.getByLabelText(t.who), 'u1')
    await user.click(screen.getByLabelText(t.reasons[2].label))
    await user.click(screen.getByRole('button', { name: t.submit }))
    expect(safety.reportUser).toHaveBeenCalledWith('u1', t.reasons[2].label)
  })

  it('disables the form when there is nobody to report', async () => {
    vi.mocked(safety.listReportablePeople).mockResolvedValue([])
    renderPage()
    expect(await screen.findByLabelText(t.who)).toBeDisabled()
  })
})
