/**
 * Plans shown in the UI. Prices are only ever "$" symbols, never numbers.
 * There are no real payments: "Subscribe" only switches the account's plan.
 */
export type PlanId = 'free' | 'premium' | 'business-free' | 'partner'

export interface Plan {
  id: PlanId
  audience: 'person' | 'business'
  name: string
  price: string
  perks: string[]
}

export const plans: Record<PlanId, Plan> = {
  free: {
    id: 'free',
    audience: 'person',
    name: 'Free',
    price: 'Free',
    perks: ['Join and post hangouts', 'Group chat', 'Map of places nearby'],
  },
  premium: {
    id: 'premium',
    audience: 'person',
    name: 'Premium',
    price: '$$$',
    perks: ['Everything in Free', 'Deals from partner places'],
  },
  'business-free': {
    id: 'business-free',
    audience: 'business',
    name: 'Free listing',
    price: 'Free',
    perks: ['Your place on the map', 'See hangouts planned at your place'],
  },
  partner: {
    id: 'partner',
    audience: 'business',
    name: 'Partner',
    price: '$$$',
    perks: ['Everything in Free listing', 'Bigger pin on the map', 'Post deals for Premium users'],
  },
}
