import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Button } from '../components/Button'
import { buttonClass } from '../components/buttonClass'
import { PersonAvatar } from '../components/PersonAvatar'
import { Spinner } from '../components/Spinner'
import { TextArea } from '../components/TextArea'
import { copy } from '../config/copy'
import { limits } from '../config/limits'
import { firstName, toneFor } from '../lib/cardStyle'
import { errorMessage } from '../lib/errorMessage'
import { minutesUntil } from '../lib/time'
import { blockUser, getHangout, joinHangout, leaveHangout, listParticipants, reportHangout } from '../services/hangouts'
import { searchPlaces } from '../services/places'
import type { Hangout, Participant } from '../services/types'
import './HangoutDetail.css'

async function load(id: string) {
  const hangout = await getHangout(id)
  // The API only shows participants to people who are in
  const participants = hangout.joined || hangout.isHost ? await listParticipants(id) : []
  return { hangout, participants }
}

export function HangoutDetail() {
  const t = copy.detail
  const { id = '' } = useParams()
  const navigate = useNavigate()

  const [data, setData] = useState<{ hangout: Hangout; participants: Participant[] } | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [panel, setPanel] = useState<'menu' | 'report' | 'block' | 'sent' | null>(null)
  const [reason, setReason] = useState('')

  useEffect(() => {
    let cancelled = false
    load(id)
      .then((result) => !cancelled && setData(result))
      .catch(() => !cancelled && setLoadFailed(true))
    return () => {
      cancelled = true
    }
  }, [id, attempt])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const retry = () => {
    setLoadFailed(false)
    setData(null)
    setAttempt((n) => n + 1)
  }

  if (loadFailed) {
    return (
      <div className="center-state">
        <div className="stack">
          <p className="muted">{copy.common.offlineText}</p>
          <Button variant="secondary" onClick={retry}>
            {copy.common.retry}
          </Button>
        </div>
      </div>
    )
  }
  if (!data) {
    return (
      <div className="center-state">
        <Spinner size="large" label={copy.common.loading} />
      </div>
    )
  }

  const { hangout, participants } = data
  const { host } = hangout
  const inside = hangout.joined || hangout.isHost
  const full = hangout.participantCount >= hangout.maxParticipants
  const place = searchPlaces(hangout.meetingPoint ?? '').find((p) => p.name === hangout.meetingPoint)
  const people = inside ? participants : [host]
  const chatLink = (
    <Link to={`/hangouts/${encodeURIComponent(id)}/chat`} className={buttonClass({ fullWidth: true })}>
      {t.openChat}
    </Link>
  )

  const join = () =>
    run(async () => {
      const updated = await joinHangout(id)
      // Joined already, even if the list of names fails to load
      setData({ hangout: updated, participants: [] })
      setData({ hangout: updated, participants: await listParticipants(id) })
    })

  const leave = () => run(async () => setData({ hangout: await leaveHangout(id), participants: [] }))

  const report = () =>
    run(async () => {
      await reportHangout(id, reason.trim())
      setReason('')
      setPanel('sent')
    })

  const block = () =>
    run(async () => {
      await blockUser(host.id)
      navigate('/home', { replace: true })
    })

  const open = (next: typeof panel) => {
    setError(null)
    setPanel(next)
  }

  return (
    <div className="detail stack">
      <header className="detail__header">
        <div className="detail__bar">
          <Link to="/home" className="detail__icon" aria-label={t.back}>
            ←
          </Link>
          {!hangout.isHost && (
            <button
              type="button"
              className="detail__icon"
              aria-label={t.more}
              aria-expanded={panel === 'menu'}
              onClick={() => open(panel === 'menu' ? null : 'menu')}
            >
              ⋯
            </button>
          )}
          {panel === 'menu' && (
            <div className="detail__menu">
              <button type="button" onClick={() => open('report')}>
                {t.report}
              </button>
              <button type="button" onClick={() => open('block')}>
                {t.blockHost}
              </button>
            </div>
          )}
        </div>
        <span className={`pill pill--${toneFor(hangout.interest.slug)}`}>{hangout.interest.name}</span>
        <h1 className="detail__title">{hangout.title}</h1>
        <p className="detail__meta">{copy.home.timeLeft(minutesUntil(hangout.expiresAt, now))}</p>
        {hangout.meetingPoint && (
          <p className="detail__meta">
            {hangout.meetingPoint}
            {place?.isPartner && <span className="detail__partner">{copy.post.partner}</span>}
          </p>
        )}
      </header>

      {panel === 'report' && (
        <section className="card stack">
          <TextArea
            label={t.reportLabel}
            value={reason}
            maxLength={limits.reportReason.max}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="detail__actions">
            <Button onClick={report} disabled={reason.trim().length < limits.reportReason.min} loading={busy}>
              {t.send}
            </Button>
            <Button variant="ghost" onClick={() => open(null)}>
              {t.cancel}
            </Button>
          </div>
        </section>
      )}
      {panel === 'block' && (
        <section className="card stack">
          <p>{t.blockConfirm(firstName(host.displayName))}</p>
          <div className="detail__actions">
            <Button onClick={block} loading={busy}>
              {t.block}
            </Button>
            <Button variant="ghost" onClick={() => open(null)}>
              {t.cancel}
            </Button>
          </div>
        </section>
      )}
      {panel === 'sent' && <p role="status">{t.reportSent}</p>}

      <section className="card detail__host">
        <PersonAvatar id={host.id} name={host.displayName} picture={host.picture} size={48} />
        <div>
          <h2 className="detail__name">{firstName(host.displayName)}</h2>
          {host.profession && <p className="detail__info">{host.profession}</p>}
          {host.aboutMe && <p className="detail__about">{host.aboutMe}</p>}
        </div>
      </section>

      <section>
        <h2 className="detail__label">{t.whosIn}</h2>
        <ul className="detail__people">
          {people.map((p) => (
            <li key={p.id} className="detail__person">
              <PersonAvatar id={p.id} name={p.displayName} picture={p.picture} size={36} />
              {firstName(p.displayName)}
            </li>
          ))}
        </ul>
        <p className="detail__info">{t.spots(hangout.participantCount, hangout.maxParticipants)}</p>
      </section>

      {hangout.description && (
        <section>
          <h2 className="detail__label">{t.about}</h2>
          <p className="detail__description">{hangout.description}</p>
        </section>
      )}

      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}

      {hangout.isHost ? (
        chatLink
      ) : hangout.joined ? (
        <div className="detail__joined">
          <p className="detail__in">{copy.home.joined}</p>
          {chatLink}
          <button type="button" className="detail__leave" onClick={leave} disabled={busy}>
            {t.leave}
          </button>
        </div>
      ) : (
        <div className="stack">
          <Button fullWidth onClick={join} disabled={full} loading={busy}>
            {full ? t.full : t.join}
          </Button>
          <Link to="/home" className={buttonClass({ variant: 'secondary', fullWidth: true })}>
            {t.notNow}
          </Link>
        </div>
      )}
    </div>
  )
}
