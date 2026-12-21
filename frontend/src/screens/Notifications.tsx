import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../components/Button'
import { Spinner } from '../components/Spinner'
import { categoryIcons } from '../config/categoryIcons'
import { copy } from '../config/copy'
import { firstName } from '../lib/cardStyle'
import { timeAgo } from '../lib/time'
import { listPendingFeedback } from '../services/feedback'
import { listNotifications, markAllRead } from '../services/notifications'
import type { AppNotification, PendingFeedback } from '../services/types'
import './Notifications.css'

const t = copy.notifications

interface Item {
  key: string
  icon: string
  title: string
  text: string
  at: string
  unread: boolean
  to?: string
}

const path = (hangoutId: string) => `/hangouts/${encodeURIComponent(hangoutId)}`

function fromNotification({ id, type, createdAt, readAt, hangout }: AppNotification): Item {
  const { title, participantCount } = hangout
  const text = {
    NEW_HANGOUT: {
      title: t.newHangout,
      text: t.newHangoutText(firstName(hangout.host.displayName), title, participantCount),
    },
    PARTICIPANT_JOINED: { title: t.joined, text: t.joinedText(title, participantCount) },
    HANGOUT_CANCELLED: { title: t.cancelled, text: t.cancelledText(title) },
  }[type]
  return {
    key: id,
    icon: categoryIcons[hangout.interest.slug] ?? '🔔',
    ...text,
    at: createdAt,
    unread: !readAt,
    // A cancelled hangout may no longer open
    to: type === 'HANGOUT_CANCELLED' ? undefined : path(hangout.id),
  }
}

const fromPending = (p: PendingFeedback): Item => ({
  key: `feedback-${p.id}`,
  icon: '🎉',
  title: t.ended(p.title),
  text: t.endedText,
  at: p.expiresAt,
  unread: false,
  to: `${path(p.id)}/feedback`,
})

export function Notifications() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [now] = useState(() => Date.now())

  useEffect(() => {
    let cancelled = false
    Promise.all([listNotifications(), listPendingFeedback()])
      .then(([notifications, pending]) => {
        if (cancelled) return
        const all = [...notifications.map(fromNotification), ...pending.map(fromPending)]
        setItems(all.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)))
        // Only after loading, so unread ones are still highlighted on this visit.
        // If it fails, the badge stays and the next visit tries again.
        markAllRead().catch(() => {})
      })
      .catch(() => !cancelled && setLoadFailed(true))
    return () => {
      cancelled = true
    }
  }, [attempt])

  const retry = () => {
    setLoadFailed(false)
    setItems(null)
    setAttempt((n) => n + 1)
  }

  return (
    <div className="notifs stack">
      <header className="notifs__top">
        <Link to="/home" className="notifs__back" aria-label={t.back}>
          ←
        </Link>
        <h1>{t.title}</h1>
      </header>

      {loadFailed ? (
        <div className="center-state">
          <div className="stack">
            <p className="muted">{copy.common.offlineText}</p>
            <Button variant="secondary" onClick={retry}>
              {copy.common.retry}
            </Button>
          </div>
        </div>
      ) : items === null ? (
        <div className="center-state">
          <Spinner size="large" label={copy.common.loading} />
        </div>
      ) : items.length === 0 ? (
        <p className="muted">{t.empty}</p>
      ) : (
        <ul className="notifs__list">
          {items.map((item) => {
            const className = item.unread ? 'notifs__item notifs__item--unread' : 'notifs__item'
            const content = (
              <>
                <span className="notifs__icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="notifs__body">
                  <span className="notifs__title">{item.title}</span>
                  <span className="notifs__text">{item.text}</span>
                </span>
                <time className="notifs__time" dateTime={item.at}>
                  {timeAgo(item.at, now)}
                </time>
              </>
            )
            return (
              <li key={item.key}>
                {item.to ? (
                  <Link to={item.to} className={className}>
                    {content}
                  </Link>
                ) : (
                  <div className={className}>{content}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
