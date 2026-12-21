import type { Hangout } from '../services/types'

/** Hangouts matching one of the user's interests first. Within each group the original order is kept. */
export function matchesFirst(hangouts: Hangout[], interestIds: ReadonlySet<string>): Hangout[] {
  const matching = hangouts.filter((h) => interestIds.has(h.interest.id))
  const others = hangouts.filter((h) => !interestIds.has(h.interest.id))
  return [...matching, ...others]
}
