import { api } from './apiClient'
import { getLocalProfile } from './localProfile'
import type { Hangout, Participant } from './types'

const path = (id: string) => `/hangouts/${encodeURIComponent(id)}`

/** Public profile fields the API does not return yet. Only known if that person signed up in this browser. */
function localFields(userId: string) {
  const p = getLocalProfile(userId)
  return p?.accountType === 'person' ? { profession: p.profession, aboutMe: p.aboutMe, picture: p.picture } : {}
}

const withHost = (h: Hangout): Hangout => ({ ...h, host: { ...h.host, ...localFields(h.host.id) } })

/** Throws ApiError NOT_FOUND. */
export async function getHangout(id: string): Promise<Hangout> {
  return withHost(await api.get<Hangout>(path(id)))
}

/** Only allowed for the host and people who joined (otherwise ApiError FORBIDDEN). */
export async function listParticipants(id: string): Promise<Participant[]> {
  const list = await api.get<Participant[]>(`${path(id)}/participants`)
  return list.map((p) => ({ ...p, picture: localFields(p.id).picture }))
}

/** Returns the updated hangout. */
export async function leaveHangout(id: string): Promise<Hangout> {
  return withHost(await api.post<Hangout>(`${path(id)}/leave`))
}

/** Throws ApiError ALREADY_REPORTED or RATE_LIMITED. */
export async function reportHangout(id: string, reason: string): Promise<void> {
  await api.post('/reports', { targetType: 'HANGOUT', targetId: id, reason })
}

export async function blockUser(userId: string): Promise<void> {
  await api.post('/blocks', { userId })
}

/** All active hangouts (newest first, at most 50). */
export function listHangouts(): Promise<Hangout[]> {
  return api.get<Hangout[]>('/hangouts?scope=all')
}

/** "I'm in". Throws ApiError HANGOUT_FULL or NOT_ACTIVE. Returns the updated hangout. */
export async function joinHangout(id: string): Promise<Hangout> {
  return withHost(await api.post<Hangout>(`${path(id)}/join`))
}

/** Exactly the fields POST /hangouts accepts. The hangout starts when it is posted. */
export interface NewHangout {
  interestId: string
  title: string
  meetingPoint: string
  durationMinutes: number
  maxParticipants: number
  description?: string
}

/** Throws ApiError TOO_MANY_HANGOUTS or RATE_LIMITED. */
export function createHangout(hangout: NewHangout): Promise<Hangout> {
  return api.post<Hangout>('/hangouts', hangout)
}

/** Unexpired hangouts the user hosts or has joined. */
export async function listMyHangouts(): Promise<Hangout[]> {
  const list = await api.get<Hangout[]>('/hangouts?scope=relevant')
  return list.filter((h) => (h.joined || h.isHost) && h.status === 'ACTIVE' && Date.parse(h.expiresAt) > Date.now())
}

/** Hangouts the user hosts or joined, newest first. The API only returns active ones for now. */
export async function listMyHistory(): Promise<Hangout[]> {
  const list = await api.get<Hangout[]>('/hangouts?scope=relevant')
  return list
    .filter((h) => h.joined || h.isHost)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}
