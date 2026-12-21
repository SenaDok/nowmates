import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../components/Button'
import { Spinner } from '../components/Spinner'
import { copy } from '../config/copy'
import { errorMessage } from '../lib/errorMessage'
import { listBlocked, unblockUser, type BlockedUser } from '../services/safety'
import './Settings.css'

export function Blocked() {
  const t = copy.blocked
  const [list, setList] = useState<BlockedUser[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    listBlocked()
      .then((l) => !cancelled && setList(l))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [])

  const unblock = async (id: string) => {
    setError(null)
    setBusy(id)
    try {
      await unblockUser(id)
      setList((l) => l?.filter((u) => u.id !== id) ?? null)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="stack">
      <div className="settings__top">
        <Link to="/settings" className="icon-btn" aria-label={t.back}>
          ←
        </Link>
        <h1>{t.title}</h1>
      </div>

      {failed ? (
        <p className="field__error" role="alert">
          {t.loadError}
        </p>
      ) : list === null ? (
        <Spinner />
      ) : list.length === 0 ? (
        <p className="muted">{t.empty}</p>
      ) : (
        <ul className="settings__group">
          {list.map((u) => (
            <li key={u.id} className="settings__row">
              <span className="settings__grow">{u.displayName}</span>
              <Button variant="secondary" size="small" loading={busy === u.id} onClick={() => unblock(u.id)}>
                {t.unblock}
              </Button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
      <p className="muted">{t.howTo}</p>
    </div>
  )
}
