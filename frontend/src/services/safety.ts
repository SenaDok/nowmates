import { api } from './apiClient'
import { listMyHangouts, listParticipants } from './hangouts'

export interface BlockedUser {
  id: string
  displayName: string
  blockedAt: string
}

export interface Person {
  id: string
  displayName: string
}

export function listBlocked(): Promise<BlockedUser[]> {
  return api.get<BlockedUser[]>('/blocks')
}

export async function unblockUser(userId: string): Promise<void> {
  await api.delete(`/blocks/${encodeURIComponent(userId)}`)
}

/** Throws ApiError ALREADY_REPORTED, CANNOT_REPORT_SELF or RATE_LIMITED. Reason is 5–500 characters. */
export async function reportUser(userId: string, reason: string): Promise<void> {
  await api.post('/reports', { targetType: 'USER', targetId: userId, reason })
}

/** Hosts and participants of the user's active hangouts, without duplicates and without the user. */
export async function listReportablePeople(meId: string): Promise<Person[]> {
  const hangouts = await listMyHangouts()
  const people = new Map<string, Person>()
  const add = (p: Person) => p.id !== meId && people.set(p.id, { id: p.id, displayName: p.displayName })
  await Promise.all(
    hangouts.map(async (h) => {
      add(h.host)
      try {
        for (const p of await listParticipants(h.id)) add(p)
      } catch {
        // Not allowed to see participants of this hangout: the host is still listed
      }
    }),
  )
  return [...people.values()]
}
