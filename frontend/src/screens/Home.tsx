import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../components/Button'
import { FilterChips } from '../components/FilterChips'
import { HangoutCard } from '../components/HangoutCard'
import { SegmentedSwitch } from '../components/SegmentedSwitch'
import { Spinner } from '../components/Spinner'
import { copy } from '../config/copy'
import { matchesFirst } from '../lib/sortHangouts'
import { listHangouts } from '../services/hangouts'
import type { Hangout } from '../services/types'
import { useAuth } from '../state/authContext'
import './Home.css'

type View = 'list' | 'map'
const ALL = 'all'

export function Home() {
  const t = copy.home
  const { user } = useAuth()
  const firstName = user?.displayName.trim().split(/\s+/)[0] ?? ''
  const interests = useMemo(() => user?.interests ?? [], [user])

  const [view, setView] = useState<View>('list')
  const [filter, setFilter] = useState(ALL)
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
    const sorted = matchesFirst(hangouts, mine)
    return filter === ALL ? sorted : sorted.filter((h) => h.interest.id === filter)
  }, [hangouts, interests, filter])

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
      <h1>{t.greeting(firstName)}</h1>

      <SegmentedSwitch<View>
        label={t.viewLabel}
        options={[
          { value: 'list', label: t.list },
          { value: 'map', label: t.map },
        ]}
        value={view}
        onChange={setView}
      />

      {view === 'map' ? (
        <p className="home__placeholder muted">{t.mapComingSoon}</p>
      ) : (
        <>
          <FilterChips
            label={t.filterLabel}
            options={[{ id: ALL, label: t.all }, ...interests.map((i) => ({ id: i.id, label: i.name }))]}
            value={filter}
            onChange={setFilter}
          />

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
        </>
      )}

      <Link to="/post" className="home__post" aria-label={t.postLabel}>
        {t.post}
      </Link>
    </div>
  )
}
