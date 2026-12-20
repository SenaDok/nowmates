import { useState } from 'react'
import { copy } from '../config/copy'
import { errorMessage } from '../lib/errorMessage'
import { minutesUntil } from '../lib/time'
import { joinHangout } from '../services/hangouts'
import type { Hangout } from '../services/types'
import { Button } from './Button'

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

  return (
    <article className="card hangout-card" aria-labelledby={`hangout-${hangout.id}`}>
      <p className="hangout-card__category">{hangout.interest.name}</p>
      <h2 id={`hangout-${hangout.id}`} className="hangout-card__title">
        {hangout.title}
      </h2>
      {hangout.meetingPoint && <p className="hangout-card__place">{hangout.meetingPoint}</p>}
      <p className="hangout-card__meta muted">
        <span>{t.endsIn(minutesUntil(hangout.expiresAt, now))}</span>
        <span aria-hidden="true"> · </span>
        <span>{t.spots(hangout.participantCount, hangout.maxParticipants)}</span>
      </p>

      {!hangout.isHost &&
        (hangout.joined ? (
          <Button variant="secondary" disabled fullWidth>
            {t.joined}
          </Button>
        ) : (
          <Button fullWidth loading={joining} disabled={full} onClick={join}>
            {t.join}
          </Button>
        ))}
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </article>
  )
}
