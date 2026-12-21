/*
 * DEMO DATA: the API has no deals yet (see docs/FRONTEND_TODO_BACKEND.md).
 * Copied from the mockup. Every deal ends today at the given hour, so none are left late in the evening.
 */

export interface DemoDeal {
  id: string
  icon: string
  business: string
  text: string
  /** Hour of today (0-23) at which the deal expires */
  endsAtHour: number
}

export const demoDeals: DemoDeal[] = [
  {
    id: 'mueller-cafe',
    icon: '☕',
    business: 'Müller Café',
    text: 'Quiet afternoon today — 10% off for any group of 2+',
    endsAtHour: 18,
  },
  {
    id: 'campus-pizza',
    icon: '🍕',
    business: 'Campus Pizza',
    text: 'Free garlic bread with every order after 3pm — perfect for a group hangout',
    endsAtHour: 20,
  },
  {
    id: 'bowling',
    icon: '🎳',
    business: 'Bowling Pfarrkirchen',
    text: '2 games for the price of 1 on weekday evenings',
    endsAtHour: 21,
  },
]
