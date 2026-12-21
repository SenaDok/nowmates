import { useState } from 'react'
import { Link } from 'react-router'
import { copy } from '../config/copy'
import { errorMessage } from '../lib/errorMessage'
import { minutesUntil } from '../lib/time'
import { joinHangout } from '../services/hangouts'
import type { Hangout } from '../services/types'
import { gradientFor, initials, toneFor } from '../lib/cardStyle'

interface HangoutCardProps {
  hangout: Hangout
  /** Current time in ms, so all cards tick together */
  now: number
  onChange: (updated: Hangout) => void
}

export function HangoutCard({ hangout, now, onChange }: HangoutCardProps) {
  const t = copy.home
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const full = hangout.participantCount >= hangout.maxParticipants

  const join = async () => {
    setJoining(true)
    setError(null)
    try {
      onChange(await joinHangout(hangout.id))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setJoining(false)
    }
  }

  const hostLine = [hangout.host.displayName, hangout.host.profession, hangout.host.area].filter(Boolean)

  return (
    <article className="card hangout-card" aria-labelledby={`hangout-${hangout.id}`}>
      <div className="hangout-card__top">
        <span className="hangout-card__avatar" style={{ background: gradientFor(hangout.host.id) }} aria-hidden="true">
          {initials(hangout.host.displayName)}
        </span>
        <div className="hangout-card__info">
          <h2 id={`hangout-${hangout.id}`} className="hangout-card__title">
            <Link to={`/hangouts/${hangout.id}`} className="hangout-card__link">
              {hangout.title}
            </Link>
          </h2>
          <p className="hangout-card__meta">
            {hostLine.map((part, i) => (
              <span key={i}>{i > 0 && <span aria-hidden="true"> · </span>}{part}</span>
            ))}
          </p>
          {hangout.meetingPoint && <p className="hangout-card__meta">{hangout.meetingPoint}</p>}
        </div>
        <span className={`pill pill--${toneFor(hangout.interest.slug)}`}>{hangout.interest.name}</span>
      </div>

      <div className="hangout-card__bottom">
        <span className="hangout-card__people">{t.peopleIn(hangout.participantCount)}</span>
        <span className="hangout-card__time">{t.timeLeft(minutesUntil(hangout.expiresAt, now))}</span>
        {!hangout.isHost &&
          (hangout.joined ? (
            <button type="button" className="hangout-card__join" disabled>
              {t.joined}
            </button>
          ) : (
            <button type="button" className="hangout-card__join" disabled={full || joining} onClick={join}>
              {t.join}
            </button>
          ))}
      </div>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </article>
  )
}
