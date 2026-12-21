import { places, type Place } from '../data/places'

export type { Place }

/** Listed places whose name contains the query. An empty query matches all. */
export function searchPlaces(query: string): Place[] {
  const q = query.trim().toLocaleLowerCase()
  return places.filter((p) => p.name.toLocaleLowerCase().includes(q))
}
