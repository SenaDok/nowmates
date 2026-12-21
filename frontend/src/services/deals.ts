import { limits } from '../config/limits'
import { demoDeals } from '../data/deals'

export interface Deal {
  id: string
  icon: string
  business: string
  text: string
  validUntil: Date
  status: 'active' | 'endsSoon'
}

/** Deals that have not expired. Demo data until the API has deals. */
export async function listActiveDeals(now = new Date()): Promise<Deal[]> {
  const soonMs = limits.dealEndsSoonHours * 60 * 60 * 1000
  return demoDeals.flatMap(({ endsAtHour, ...deal }) => {
    const validUntil = new Date(now)
    validUntil.setHours(endsAtHour, 0, 0, 0)
    const left = validUntil.getTime() - now.getTime()
    if (left <= 0) return []
    return [{ ...deal, validUntil, status: left <= soonMs ? ('endsSoon' as const) : ('active' as const) }]
  })
}
