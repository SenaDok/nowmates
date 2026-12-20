import { copy } from '../config/copy'
import { limits } from '../config/limits'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim()
  return EMAIL_PATTERN.test(trimmed) && trimmed.length <= limits.emailMax
}

export type FieldErrors<K extends string> = Partial<Record<K, string>>

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean)
}

const e = copy.signup.errors

/** Step 1 of both flows: name (or business name), email, password. */
export function validateAccount(
  values: { name: string; email: string; password: string },
  kind: 'person' | 'business',
): FieldErrors<'name' | 'email' | 'password'> {
  const errors: FieldErrors<'name' | 'email' | 'password'> = {}
  const name = values.name.trim()
  if (!name) errors.name = kind === 'person' ? e.nameRequired : e.businessNameRequired
  else if (name.length > limits.displayNameMax) errors.name = e.tooLong(limits.displayNameMax)

  if (!values.email.trim()) errors.email = e.emailRequired
  else if (!isValidEmail(values.email)) errors.email = e.emailInvalid

  if (values.password.length < limits.passwordMin) errors.password = e.passwordTooShort(limits.passwordMin)
  else if (values.password.length > limits.passwordMax) errors.password = e.tooLong(limits.passwordMax)
  return errors
}

/** The area is required: a typed district/city or rounded coordinates. */
export function validateArea(area: { label?: string; lat?: number; lng?: number }): FieldErrors<'area'> {
  const hasCoords = area.lat !== undefined && area.lng !== undefined
  return area.label?.trim() || hasCoords ? {} : { area: e.areaRequired }
}

export function validateInterests(ids: string[]): FieldErrors<'interests'> {
  if (ids.length < limits.minInterests) return { interests: e.interestsTooFew(limits.minInterests) }
  if (ids.length > limits.maxInterests) return { interests: e.interestsTooMany(limits.maxInterests) }
  return {}
}
