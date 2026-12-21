import { defaultAvatarFor } from '../config/avatars'
import type { BusinessCategoryId } from '../config/businessCategories'
import { register } from './auth'
import { setMyInterests } from './interests'
import { saveLocalProfile, type Area, type Gender, type Picture } from './localProfile'
import type { User } from './types'

export interface AccountFields {
  name: string
  email: string
  password: string
}

export interface PersonSignupForm extends AccountFields {
  gender: Gender
  profession: string
  aboutMe: string
  /** null when skipped: a default avatar is assigned from the name */
  picture: Picture | null
  interestIds: string[]
  area: Area
}

export interface BusinessSignupForm extends AccountFields {
  category: BusinessCategoryId
  address: string
  description: string
  logoDataUrl: string | null
}

export interface SignupOptions {
  /** The account created by an earlier attempt whose later steps failed. Register is then skipped. */
  existingUser?: User | null
  /** Called as soon as the account exists, so a retry can resume. */
  onRegistered?: (user: User) => void
}

const optional = (value: string) => value.trim() || undefined

async function ensureAccount(form: AccountFields, options: SignupOptions): Promise<User> {
  if (options.existingUser) return options.existingUser
  const user = await register(form.email, form.password, form.name)
  options.onRegistered?.(user)
  return user
}

/** Creates a person account: register, set interests, then keep the extra profile fields in the browser. */
export async function signUpPerson(form: PersonSignupForm, options: SignupOptions = {}): Promise<User> {
  const user = await ensureAccount(form, options)
  await setMyInterests(form.interestIds)

  const area: Area = {}
  const label = optional(form.area.label ?? '')
  if (label) area.label = label
  if (form.area.lat !== undefined && form.area.lng !== undefined) {
    area.lat = form.area.lat
    area.lng = form.area.lng
  }

  saveLocalProfile(user.id, {
    accountType: 'person',
    gender: form.gender,
    profession: optional(form.profession),
    aboutMe: optional(form.aboutMe),
    picture: form.picture ?? { kind: 'avatar', avatarId: defaultAvatarFor(form.name).id },
    area,
  })
  return user
}

/** Creates a business account. The API has no business fields yet, so they are kept in the browser. */
export async function signUpBusiness(form: BusinessSignupForm, options: SignupOptions = {}): Promise<User> {
  const user = await ensureAccount(form, options)
  saveLocalProfile(user.id, {
    accountType: 'business',
    category: form.category,
    address: form.address.trim(),
    description: optional(form.description),
    logoDataUrl: form.logoDataUrl ?? undefined,
  })
  return user
}
