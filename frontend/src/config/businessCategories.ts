/** Categories a business can choose at sign-up. */
export const businessCategories = [
  { id: 'cafe', label: 'Café' },
  { id: 'restaurant', label: 'Restaurant' },
  { id: 'bar', label: 'Bar' },
  { id: 'sports', label: 'Sports venue' },
  { id: 'games', label: 'Games & entertainment' },
  { id: 'cinema', label: 'Cinema' },
  { id: 'other', label: 'Other' },
] as const

/** Emoji shown on a business's deals. */
export const businessCategoryIcons: Record<BusinessCategoryId, string> = {
  cafe: '☕',
  restaurant: '🍕',
  bar: '🍻',
  sports: '🏃',
  games: '🎮',
  cinema: '🎬',
  other: '🏪',
}

export type BusinessCategoryId = (typeof businessCategories)[number]['id']
