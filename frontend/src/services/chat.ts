import { io } from 'socket.io-client'
import { API_URL } from '../config/env'
import { api, ApiError } from './apiClient'
import { getLocalProfile } from './localProfile'
import { tokenStorage } from './tokenStorage'
import type { ApiErrorBody, Message } from './types'

const ACK_TIMEOUT_MS = 10_000

function withPicture(m: Message): Message {
  const profile = getLocalProfile(m.sender.id)
  return profile?.accountType === 'person' ? { ...m, sender: { ...m.sender, picture: profile.picture } } : m
}

/** The newest 100 messages, oldest first. Throws ApiError FORBIDDEN or CHAT_CLOSED. */
export async function listMessages(hangoutId: string): Promise<Message[]> {
  const list = await api.get<Message[]>(`/hangouts/${encodeURIComponent(hangoutId)}/messages?limit=100`)
  return list.map(withPicture)
}

export interface ChatHandlers {
  onMessage: (message: Message) => void
  /** Joined the room, also after a reconnect. Messages may have been missed before this. */
  onJoined: () => void
  /** The server says this chat is over, or this user is not in it */
  onClosed: () => void
}

type Ack = ({ ok: true; message?: Message } | ({ ok: false } & ApiErrorBody)) | undefined

/** Live chat over Socket.IO (see src/realtime.ts). Call close() when leaving the page. */
export function openChat(hangoutId: string, handlers: ChatHandlers) {
  const socket = io(API_URL, { auth: (send) => send({ token: tokenStorage.get() }) })

  const emit = async (event: string, payload: object) => {
    let res: Ack
    try {
      res = await socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event, payload)
    } catch {
      throw new ApiError(0, 'NETWORK_ERROR', 'The server could not be reached')
    }
    if (!res?.ok) throw new ApiError(0, res?.error.code ?? 'INTERNAL_ERROR', res?.error.message ?? '')
    return res
  }

  socket.on('connect', () => {
    emit('chat:join', { hangoutId }).then(handlers.onJoined, (err: ApiError) => {
      if (err.code === 'FORBIDDEN' || err.code === 'CHAT_CLOSED') handlers.onClosed()
    })
  })
  socket.on('chat:message', (m: Message) => {
    if (m.hangoutId === hangoutId) handlers.onMessage(withPicture(m))
  })
  socket.on('chat:closed', (e: { hangoutId: string }) => {
    if (e.hangoutId === hangoutId) handlers.onClosed()
  })

  return {
    /** Throws ApiError RATE_LIMITED, CHAT_CLOSED or NETWORK_ERROR. */
    async send(body: string): Promise<Message> {
      const res = await emit('chat:send', { hangoutId, body })
      return withPicture(res.message!)
    },
    close() {
      socket.disconnect()
    },
  }
}
