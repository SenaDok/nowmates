import { api } from './apiClient'
import { deleteDealsOf } from './deals'
import { tokenStorage } from './tokenStorage'
import type { Me } from './types'

/** Pauses or resumes new-hangout notifications. */
export function setNotificationsPaused(paused: boolean): Promise<Me> {
  return api.put<Me>('/me/notifications', { paused })
}

/** Deletes the account and its data. Throws ApiError INVALID_PASSWORD. Also forgets this user's data kept in the browser. */
export async function deleteAccount(userId: string, password: string): Promise<void> {
  await api.delete('/me', { password })
  tokenStorage.clear()
  deleteDealsOf(userId)
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('nowmates.') && key.endsWith(`.${userId}`)) localStorage.removeItem(key)
    }
  } catch {
    // Nothing more to clean up
  }
}
