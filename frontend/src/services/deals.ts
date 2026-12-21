import { businessCategoryIcons } from '../config/businessCategories'
import { limits } from '../config/limits'
import { demoDeals } from '../data/deals'
import { getLocalProfile } from './localProfile'

export interface Deal {
  id: string
  icon: string
  business: string
  text: string
  validUntil: Date
  status: 'active' | 'endsSoon'
}

export type DealStatus = Deal['status'] | 'ended'

/** A deal posted by a business, kept in this browser until the API has deals. */
interface StoredDeal {
  id: string
  ownerId: string
  icon: string
  business: string
  title: string
  description: string
  validUntil: string
}

export interface MyDeal {
  id: string
  title: string
  validUntil: Date
  status: DealStatus
}

const KEY = 'nowmates.deals'

function readStored(): StoredDeal[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as StoredDeal[]) : []
  } catch {
    return []
  }
}

function statusOf(validUntil: Date, now: Date): DealStatus {
  const left = validUntil.getTime() - now.getTime()
  if (left <= 0) return 'ended'
  return left <= limits.dealEndsSoonHours * 60 * 60 * 1000 ? 'endsSoon' : 'active'
}

/** Deals that have not expired: demo deals plus the ones businesses posted. */
export async function listActiveDeals(now = new Date()): Promise<Deal[]> {
  const demo = demoDeals.flatMap(({ endsAtHour, ...deal }): Deal[] => {
    const validUntil = new Date(now)
    validUntil.setHours(endsAtHour, 0, 0, 0)
    const status = statusOf(validUntil, now)
    return status === 'ended' ? [] : [{ ...deal, validUntil, status }]
  })
  const posted = readStored().flatMap((d): Deal[] => {
    const validUntil = new Date(d.validUntil)
    const status = statusOf(validUntil, now)
    if (status === 'ended') return []
    const text = d.description ? `${d.title} — ${d.description}` : d.title
    return [{ id: d.id, icon: d.icon, business: d.business, text, validUntil, status }]
  })
  return [...posted, ...demo]
}

export interface NewDeal {
  title: string
  description: string
  /** Date input value, YYYY-MM-DD. The deal ends at the end of that day. */
  validUntil: string
}

/** Saves a deal for this business. Throws if the browser refuses to store it. */
export function postDeal(owner: { id: string; displayName: string }, deal: NewDeal): void {
  const profile = getLocalProfile(owner.id)
  const business = profile?.accountType === 'business' ? profile : null
  const [y, m, d] = deal.validUntil.split('-').map(Number)
  const stored: StoredDeal = {
    id: `deal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ownerId: owner.id,
    icon: business ? businessCategoryIcons[business.category] : businessCategoryIcons.other,
    business: business?.name || owner.displayName,
    title: deal.title.trim(),
    description: deal.description.trim(),
    validUntil: new Date(y, m - 1, d, 23, 59, 59).toISOString(),
  }
  localStorage.setItem(KEY, JSON.stringify([stored, ...readStored()]))
}

/** All deals of one business, newest first, including ended ones. */
export function listMyDeals(ownerId: string, now = new Date()): MyDeal[] {
  return readStored()
    .filter((d) => d.ownerId === ownerId)
    .map((d) => {
      const validUntil = new Date(d.validUntil)
      return { id: d.id, title: d.title, validUntil, status: statusOf(validUntil, now) }
    })
}

/** Removes a business's deals (used when its account is deleted). */
export function deleteDealsOf(ownerId: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(readStored().filter((d) => d.ownerId !== ownerId)))
  } catch {
    // Nothing more to clean up
  }
}
