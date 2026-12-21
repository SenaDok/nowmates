import { api } from './apiClient'
import type { Noise, PendingFeedback } from './types'

export function listPendingFeedback(): Promise<PendingFeedback[]> {
  return api.get<PendingFeedback[]>('/me/pending-feedback')
}

/** "Yes, I was there". Throws ApiError NOT_ENDED, NOT_ELIGIBLE or FEEDBACK_CLOSED. */
export async function sendMet(hangoutId: string): Promise<void> {
  await api.post(`/hangouts/${encodeURIComponent(hangoutId)}/feedback`, { met: true })
}

/** The API has no noise rating yet (see docs/FRONTEND_TODO_BACKEND.md), so it stays in this browser. */
export function saveNoiseRating(userId: string, hangoutId: string, placeName: string, noise: Noise): void {
  try {
    localStorage.setItem(`nowmates.noise.${userId}.${hangoutId}`, JSON.stringify({ placeName, noise }))
  } catch {
    // Optional rating: a full or blocked storage must not stop the user
  }
}
