import { api } from './apiClient'
import type { Hangout } from './types'

/** All active hangouts (newest first, at most 50). */
export function listHangouts(): Promise<Hangout[]> {
  return api.get<Hangout[]>('/hangouts?scope=all')
}

/** "I'm in". Throws ApiError HANGOUT_FULL or NOT_ACTIVE. Returns the updated hangout. */
export function joinHangout(id: string): Promise<Hangout> {
  return api.post<Hangout>(`/hangouts/${encodeURIComponent(id)}/join`)
}
