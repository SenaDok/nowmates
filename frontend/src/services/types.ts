// Shapes from docs/openapi.yaml. Keep in sync with the backend contract.
import type { Picture } from './localProfile'

export interface Interest {
  id: string
  slug: string
  name: string
}

/** UserSummary in the OpenAPI spec. */
export interface User {
  id: string
  email: string
  displayName: string
}

export interface Me extends User {
  notificationsPaused: boolean
  interests: Interest[]
}

export interface AuthResponse {
  token: string
  user: User
}

export type HangoutStatus = 'ACTIVE' | 'CANCELLED' | 'EXPIRED'

export interface Hangout {
  id: string
  title: string
  description: string | null
  meetingPoint: string | null
  maxParticipants: number
  /** Includes the host */
  participantCount: number
  status: HangoutStatus
  createdAt: string
  expiresAt: string
  interest: Interest
  /** profession and area are not in the API yet (see docs/FRONTEND_TODO_BACKEND.md) */
  host: { id: string; displayName: string; profession?: string; area?: string; aboutMe?: string; picture?: Picture }
  isHost: boolean
  joined: boolean
}

export interface Participant {
  id: string
  displayName: string
  joinedAt: string
  /** Not in the API yet */
  picture?: Picture
}

export interface Message {
  id: string
  hangoutId: string
  body: string
  createdAt: string
  /** picture is not in the API yet */
  sender: { id: string; displayName: string; picture?: Picture }
}

export interface AppNotification {
  id: string
  type: 'NEW_HANGOUT' | 'HANGOUT_CANCELLED' | 'PARTICIPANT_JOINED'
  createdAt: string
  readAt: string | null
  hangout: {
    id: string
    title: string
    participantCount: number
    interest: Interest
    host: { id: string; displayName: string }
  }
}

/** An ended hangout the user has not answered "did you meet?" for */
export interface PendingFeedback {
  id: string
  title: string
  expiresAt: string
  interest: Interest
}

/** How loud the spot was. Not in the API yet. */
export type Noise = 'QUIET' | 'AVERAGE' | 'TOO_LOUD'

export interface ApiErrorBody {
  error: { code: string; message: string }
}
