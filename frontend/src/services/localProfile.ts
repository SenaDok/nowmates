import type { BusinessCategoryId } from '../config/businessCategories'

/*
 * Profile data the API does not store yet (see docs/FRONTEND_TODO_BACKEND.md).
 * It is kept in this browser only, per user id. When the backend adds these fields,
 * only this file has to change.
 */

export type Gender = 'male' | 'female' | 'other'

export type Picture = { kind: 'photo'; dataUrl: string } | { kind: 'avatar'; avatarId: string }

export interface Area {
  /** Typed district or city */
  label?: string
  /** Rounded coordinates (see limits.coordDecimals) */
  lat?: number
  lng?: number
}

export interface PersonExtras {
  accountType: 'person'
  gender: Gender
  profession?: string
  aboutMe?: string
  picture: Picture
  area: Area
}

export interface BusinessExtras {
  accountType: 'business'
  /** Set when the business renames itself; the API cannot do that yet */
  name?: string
  category: BusinessCategoryId
  address: string
  description?: string
  logoDataUrl?: string
}

export type LocalProfile = PersonExtras | BusinessExtras

const keyFor = (userId: string) => `nowmates.profile.${userId}`

/** Throws if the browser refuses to store it (for example when storage is full). */
export function saveLocalProfile(userId: string, profile: LocalProfile): void {
  localStorage.setItem(keyFor(userId), JSON.stringify(profile))
}

export function getLocalProfile(userId: string): LocalProfile | null {
  try {
    const raw = localStorage.getItem(keyFor(userId))
    return raw ? (JSON.parse(raw) as LocalProfile) : null
  } catch {
    return null
  }
}

/** The home page for this account: businesses have their own pages. */
export function homePathFor(userId: string): string {
  return getLocalProfile(userId)?.accountType === 'business' ? '/business' : '/home'
}

export interface BusinessEdit {
  name: string
  category: BusinessCategoryId
  address: string
  description: string
}

/** Saves the business's own details (browser only). Throws if the browser refuses to store them. */
export function updateBusinessProfile(userId: string, edit: BusinessEdit): void {
  const current = getLocalProfile(userId)
  if (current?.accountType !== 'business') return
  saveLocalProfile(userId, {
    ...current,
    name: edit.name.trim(),
    category: edit.category,
    address: edit.address.trim(),
    description: edit.description.trim() || undefined,
  })
}
