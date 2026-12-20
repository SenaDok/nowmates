import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { copy } from '../../config/copy'
import { limits } from '../../config/limits'
import { ApiError } from '../../services/apiClient'
import * as authService from '../../services/auth'
import * as interestsService from '../../services/interests'
import { getLocalProfile } from '../../services/localProfile'
import { AuthProvider } from '../../state/AuthProvider'
import { Signup } from './Signup'

vi.mock('../../services/auth', () => ({
  hasSession: vi.fn(() => false),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}))

vi.mock('../../services/interests', () => ({
  listInterests: vi.fn(),
  setMyInterests: vi.fn(),
}))

const INTERESTS = [
  { id: 'i1', slug: 'cafe', name: 'Café' },
  { id: 'i2', slug: 'walk', name: 'Walk' },
  { id: 'i3', slug: 'gaming', name: 'Gaming' },
  { id: 'i4', slug: 'cinema', name: 'Cinema' },
]
const USER = { id: 'u1', email: 'sam@example.com', displayName: 'Sam Lee' }
const f = copy.signup.fields
const e = copy.signup.errors

function renderSignup(url = '/signup') {
  const view = render(
    <MemoryRouter initialEntries={[url]}>
      <AuthProvider>
        <Routes>
          <Route path="/signup" element={<Signup />} />
          <Route path="/home" element={<p>Home screen</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
  const flow = (kind: 'person' | 'business') => within(view.container.querySelector<HTMLElement>(`[data-flow="${kind}"]`)!)
  return { user: userEvent.setup(), flow }
}

type Flow = ReturnType<ReturnType<typeof renderSignup>['flow']>
type User = ReturnType<typeof userEvent.setup>

async function fillAccount(user: User, p: Flow, nameLabel = f.name) {
  await user.type(p.getByLabelText(nameLabel), 'Sam Lee')
  await user.type(p.getByLabelText(f.email), 'sam@example.com')
  await user.type(p.getByLabelText(f.password), 'secret123')
  await user.click(p.getByRole('button', { name: copy.signup.next }))
}

describe('Sign-up', () => {
  beforeEach(() => {
    vi.mocked(authService.register).mockReset().mockResolvedValue(USER)
    vi.mocked(authService.getMe).mockReset().mockResolvedValue({ ...USER, notificationsPaused: false, interests: [] })
    vi.mocked(interestsService.listInterests).mockReset().mockResolvedValue(INTERESTS)
    vi.mocked(interestsService.setMyInterests).mockReset().mockResolvedValue({ ...USER, notificationsPaused: false, interests: [] })
  })

  it('shows errors on step 1 and does not move on', async () => {
    const { user, flow } = renderSignup()
    const p = flow('person')
    await user.click(p.getByRole('button', { name: copy.signup.next }))

    expect(p.getByText(e.nameRequired)).toBeInTheDocument()
    expect(p.getByText(e.emailRequired)).toBeInTheDocument()
    expect(p.getByText(e.passwordTooShort(limits.passwordMin))).toBeInTheDocument()
    expect(p.getByText(copy.signup.progress(1, 3))).toBeInTheDocument()
  })

  it('requires a gender on step 2 and marks optional fields', async () => {
    const { user, flow } = renderSignup()
    const p = flow('person')
    await fillAccount(user, p)

    expect(p.getByText(copy.signup.progress(2, 3))).toBeInTheDocument()
    expect(p.getAllByText(copy.optional).length).toBeGreaterThanOrEqual(3)
    await user.click(p.getByRole('button', { name: copy.signup.next }))
    expect(p.getByText(e.genderRequired)).toBeInTheDocument()
  })

  it('needs at least 3 interests', async () => {
    const { user, flow } = renderSignup()
    const p = flow('person')
    await fillAccount(user, p)
    await user.click(p.getByLabelText(f.genderOptions.female))
    await user.click(p.getByRole('button', { name: copy.signup.next }))

    await user.click(await p.findByLabelText('Café'))
    await user.click(p.getByLabelText('Walk'))
    await user.click(p.getByRole('button', { name: copy.signup.submit }))

    expect(p.getByText(e.interestsTooFew(limits.minInterests))).toBeInTheDocument()
    // The area is required too
    expect(p.getByText(e.areaRequired)).toBeInTheDocument()
    expect(p.queryByText(copy.optional)).not.toBeInTheDocument()
    expect(authService.register).not.toHaveBeenCalled()
  })

  it('creates a person account, saves the extras and goes to Home', async () => {
    const { user, flow } = renderSignup()
    const p = flow('person')
    await fillAccount(user, p)
    await user.click(p.getByLabelText(f.genderOptions.other))
    await user.type(p.getByLabelText(new RegExp(f.profession)), 'Nurse')
    await user.click(p.getByRole('button', { name: copy.signup.next }))
    for (const name of ['Café', 'Walk', 'Gaming']) await user.click(await p.findByLabelText(name))
    await user.type(p.getByLabelText(new RegExp(f.area)), 'Kreuzberg')
    await user.click(p.getByRole('button', { name: copy.signup.submit }))

    expect(await screen.findByText('Home screen')).toBeInTheDocument()
    expect(authService.register).toHaveBeenCalledWith('sam@example.com', 'secret123', 'Sam Lee')
    expect(interestsService.setMyInterests).toHaveBeenCalledWith(['i1', 'i2', 'i3'])
    expect(getLocalProfile('u1')).toMatchObject({
      accountType: 'person',
      gender: 'other',
      profession: 'Nurse',
      area: { label: 'Kreuzberg' },
      // Picture skipped: an avatar is assigned
      picture: { kind: 'avatar' },
    })
  })

  it('goes back to step 1 when the email is taken', async () => {
    vi.mocked(authService.register).mockRejectedValue(new ApiError(409, 'EMAIL_TAKEN', 'taken'))
    const { user, flow } = renderSignup()
    const p = flow('person')
    await fillAccount(user, p)
    await user.click(p.getByLabelText(f.genderOptions.male))
    await user.click(p.getByRole('button', { name: copy.signup.next }))
    for (const name of ['Café', 'Walk', 'Gaming']) await user.click(await p.findByLabelText(name))
    await user.type(p.getByLabelText(new RegExp(f.area)), 'Mitte')
    await user.click(p.getByRole('button', { name: copy.signup.submit }))

    expect(await p.findByText(copy.apiErrors.EMAIL_TAKEN)).toBeInTheDocument()
    expect(p.getByText(copy.signup.progress(1, 3))).toBeInTheDocument()
  })

  it('opens on the business side with ?type=business and signs up a business', async () => {
    const { user, flow } = renderSignup('/signup?type=business')
    expect(screen.getByRole('radio', { name: copy.accountTypes.business.label })).toBeChecked()
    const b = flow('business')
    expect(b.getByText(copy.signup.progress(1, 2))).toBeInTheDocument()

    await fillAccount(user, b, f.businessName)
    await user.click(b.getByRole('button', { name: copy.signup.submit }))
    expect(b.getByText(e.categoryRequired)).toBeInTheDocument()
    expect(b.getByText(e.addressRequired)).toBeInTheDocument()

    await user.selectOptions(b.getByLabelText(f.category), 'cafe')
    await user.type(b.getByLabelText(f.address), 'Main Street 1, 10115 Berlin')
    await user.click(b.getByRole('button', { name: copy.signup.submit }))

    expect(await screen.findByText('Home screen')).toBeInTheDocument()
    expect(interestsService.setMyInterests).not.toHaveBeenCalled()
    expect(getLocalProfile('u1')).toMatchObject({ accountType: 'business', category: 'cafe' })
  })
})
