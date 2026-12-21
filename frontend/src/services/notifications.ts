import { api } from './apiClient'
import type { AppNotification } from './types'

/** From the last 24 hours, newest first. */
export function listNotifications(): Promise<AppNotification[]> {
  return api.get<AppNotification[]>('/notifications')
}

export async function markAllRead(): Promise<void> {
  await api.post('/notifications/read-all')
}

export async function getUnreadCount(): Promise<number> {
  const res = await api.get<{ unread: number }>('/notifications/unread-count')
  return res.unread
}
