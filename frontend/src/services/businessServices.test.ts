import { beforeEach, describe, expect, it } from 'vitest'
import { deleteDealsOf, listActiveDeals, listMyDeals, postDeal } from './deals'
import { saveLocalProfile } from './localProfile'
import { isPartner, subscribePartner, unsubscribePartner } from './partner'

const OWNER = { id: 'biz', displayName: 'Café Linde' }

function dayOffset(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

describe('partner', () => {
  beforeEach(() => localStorage.clear())

  it('subscribes and unsubscribes', () => {
    expect(isPartner('biz')).toBe(false)
    subscribePartner('biz')
    expect(isPartner('biz')).toBe(true)
    unsubscribePartner('biz')
    expect(isPartner('biz')).toBe(false)
  })
})

describe('posted deals', () => {
  beforeEach(() => {
    localStorage.clear()
    saveLocalProfile('biz', { accountType: 'business', category: 'cafe', address: 'Main St 1' })
  })

  it('shows up for users and in the business list', async () => {
    postDeal(OWNER, { title: '2 for 1', description: 'On coffee', validUntil: dayOffset(3) })
    const active = await listActiveDeals()
    expect(active[0]).toMatchObject({ business: 'Café Linde', icon: '☕', text: '2 for 1 — On coffee', status: 'active' })
    expect(listMyDeals('biz')).toMatchObject([{ title: '2 for 1', status: 'active' }])
  })

  it('marks a deal that ends tonight as ending soon, and an old one as ended', async () => {
    const now = new Date()
    now.setHours(22, 30, 0, 0)
    postDeal(OWNER, { title: 'Tonight', description: 'x', validUntil: dayOffset(0) })
    expect(listMyDeals('biz', now)[0].status).toBe('endsSoon')
    const later = new Date(now.getTime() + 2 * 60 * 60 * 1000)
    expect(listMyDeals('biz', later)[0].status).toBe('ended')
    expect((await listActiveDeals(later)).some((d) => d.text.startsWith('Tonight'))).toBe(false)
  })

  it('is removed with the account', () => {
    postDeal(OWNER, { title: 'A', description: 'x', validUntil: dayOffset(1) })
    deleteDealsOf('biz')
    expect(listMyDeals('biz')).toEqual([])
  })
})
