import { api } from './apiClient'
import type { Interest, Me } from './types'

/** All interests, sorted by name. No login needed. */
export function listInterests(): Promise<Interest[]> {
  return api.get<Interest[]>('/interests', { auth: false })
}

/** Replaces the current user's interests. */
export function setMyInterests(interestIds: string[]): Promise<Me> {
  return api.put<Me>('/me/interests', { interestIds })
}
