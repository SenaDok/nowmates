import { api } from './apiClient'

export async function getUnreadCount(): Promise<number> {
  const res = await api.get<{ unread: number }>('/notifications/unread-count')
  return res.unread
}
