import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { NotificationBell } from '../components/NotificationBell'
import { ChatBubble } from '../components/ChatBubble'
import { Button } from '../components/Button'
import { HangoutCard } from '../components/HangoutCard'
import { Spinner } from '../components/Spinner'
import { copy } from '../config/copy'
import { matchesFirst } from '../lib/sortHangouts'
import { listHangouts } from '../services/hangouts'
import type { Hangout } from '../services/types'
import { useAuth } from '../state/authContext'
import './Home.css'

const dayPeriod = (hour: number) => (hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening')

export function Home() {
  const t = copy.home
  const { user } = useAuth()
  const firstName = user?.displayName.trim().split(/\s+/)[0] ?? ''
  const interests = useMemo(() => user?.interests ?? [], [user])

  const [hangouts, setHangouts] = useState<Hangout[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let cancelled = false
    listHangouts()
      .then((list) => !cancelled && setHangouts(list))
      .catch(() => !cancelled && setLoadFailed(true))
    return () => {
      cancelled = true
    }
  }, [attempt])

  // Keep "Ends in …" current
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const visible = useMemo(() => {
    if (!hangouts) return []
    const mine = new Set(interests.map((i) => i.id))
    return matchesFirst(hangouts, mine)
  }, [hangouts, interests])

  const replaceHangout = useCallback(
    (updated: Hangout) => setHangouts((list) => list?.map((h) => (h.id === updated.id ? updated : h)) ?? null),
    [],
  )

  const retry = () => {
    setLoadFailed(false)
    setHangouts(null)
    setAttempt((n) => n + 1)
  }

  return (
    <div className="home stack">
      <div className="home__top">
        <div>
          <p className="home__greeting">{t.greeting(dayPeriod(new Date(now).getHours()), firstName)}</p>
          <h1>
            {t.title} <span className="home__accent">{t.titleAccent}</span>
          </h1>
        </div>
        <div className="home__icons">
          <NotificationBell />
          <Link to="/settings" className="icon-btn" aria-label={copy.nav.settings}>
            ⚙️
          </Link>
        </div>
      </div>

      {hangouts !== null && <p className="home__label">{t.matching(visible.length)}</p>}

      {loadFailed ? (
        <div className="center-state">
          <div className="stack">
            <p className="muted">{copy.common.offlineText}</p>
            <Button variant="secondary" onClick={retry}>
              {copy.common.retry}
            </Button>
          </div>
        </div>
      ) : hangouts === null ? (
        <div className="center-state">
          <Spinner size="large" label={copy.common.loading} />
        </div>
      ) : visible.length === 0 ? (
        <p className="home__placeholder">
          {t.emptyText} <Link to="/post">{t.emptyCta}</Link>
        </p>
      ) : (
        <ul className="home__list">
          {visible.map((h) => (
            <li key={h.id}>
              <HangoutCard hangout={h} now={now} onChange={replaceHangout} />
            </li>
          ))}
        </ul>
      )}

      <ChatBubble refreshKey={hangouts} />
    </div>
  )
}
