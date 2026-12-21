import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { copy } from '../config/copy'
import { limits } from '../config/limits'
import { minutesUntil } from '../lib/time'
import { listMyHangouts } from '../services/hangouts'
import type { Hangout } from '../services/types'
import './ChatBubble.css'

const chatPath = (h: Hangout) => `/hangouts/${encodeURIComponent(h.id)}/chat`

/**
 * Floating button to the chats of the user's active hangouts, polled like the bell.
 * A change of `refreshKey` reloads right away.
 */
export function ChatBubble({ refreshKey }: { refreshKey?: unknown }) {
  const [data, setData] = useState<{ hangouts: Hangout[]; now: number }>({ hangouts: [], now: 0 })
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = () =>
      listMyHangouts()
        .then((hangouts) => !cancelled && setData({ hangouts, now: Date.now() }))
        // Keep the last known list; the next poll tries again
        .catch(() => {})
    void load()
    const timer = window.setInterval(load, limits.unreadPollMs)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [refreshKey])

  const { hangouts, now } = data
  if (hangouts.length === 0) return null

  // participantCount includes the user
  const others = hangouts.reduce((sum, h) => sum + h.participantCount - 1, 0)
  const label = copy.chatBubble.label(others)
  const content = (
    <>
      <span aria-hidden="true">💬</span>
      {others > 0 && (
        <span className="chat-bubble__badge" aria-hidden="true">
          {copy.chatBubble.badge(others)}
        </span>
      )}
    </>
  )

  return (
    <div className="chat-bubble">
      {hangouts.length === 1 ? (
        <Link to={chatPath(hangouts[0])} className="chat-bubble__button" aria-label={label}>
          {content}
        </Link>
      ) : (
        <>
          {open && (
            <ul className="chat-bubble__list">
              {hangouts.map((h) => (
                <li key={h.id}>
                  <Link to={chatPath(h)}>
                    <span>{h.title}</span>
                    <span className="chat-bubble__time">{copy.home.timeLeft(minutesUntil(h.expiresAt, now))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="chat-bubble__button"
            aria-label={label}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {content}
          </button>
        </>
      )}
    </div>
  )
}
