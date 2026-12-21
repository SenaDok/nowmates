import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Button } from '../components/Button'
import { Spinner } from '../components/Spinner'
import { copy } from '../config/copy'
import { errorMessage } from '../lib/errorMessage'
import { saveNoiseRating, sendMet } from '../services/feedback'
import { getHangout } from '../services/hangouts'
import type { Hangout, Noise } from '../services/types'
import { useAuth } from '../state/authContext'
import './Feedback.css'

const NOISE: Noise[] = ['QUIET', 'AVERAGE', 'TOO_LOUD']

export function Feedback() {
  const t = copy.feedback
  const { id = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [hangout, setHangout] = useState<Hangout | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [noise, setNoise] = useState<Noise | null>(null)

  useEffect(() => {
    let cancelled = false
    getHangout(id)
      .then((h) => !cancelled && setHangout(h))
      .catch((err) => !cancelled && setLoadError(errorMessage(err)))
    return () => {
      cancelled = true
    }
  }, [id, attempt])

  const retry = () => {
    setLoadError(null)
    setAttempt((n) => n + 1)
  }

  if (loadError) {
    return (
      <div className="center-state">
        <div className="stack">
          <p className="muted">{loadError}</p>
          <Button variant="secondary" onClick={retry}>
            {copy.common.retry}
          </Button>
        </div>
      </div>
    )
  }
  if (!hangout) {
    return (
      <div className="center-state">
        <Spinner size="large" label={copy.common.loading} />
      </div>
    )
  }

  const place = hangout.meetingPoint

  const wasThere = async () => {
    setSending(true)
    setError(null)
    try {
      await sendMet(id)
      setSent(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  const finish = () => {
    if (user && place && noise) saveNoiseRating(user.id, id, place, noise)
    navigate('/home')
  }

  return (
    <div className="feedback stack">
      <h1>{t.title}</h1>
      <div className="feedback__intro">
        <span className="feedback__emoji" aria-hidden="true">
          🎉
        </span>
        <h2>{t.done(hangout.title)}</h2>
      </div>

      <div className="card">
        <button
          type="button"
          className="feedback__yes"
          aria-pressed={sent}
          disabled={sending || sent}
          onClick={wasThere}
        >
          {t.wasThere}
        </button>
        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
      </div>

      {place && (
        <section className="feedback__spot">
          <h2>📍 {t.spot(place)}</h2>
          <div className="feedback__chips">
            {NOISE.map((n) => (
              <button
                key={n}
                type="button"
                className="feedback__chip"
                aria-pressed={noise === n}
                // Optional: tapping again clears it
                onClick={() => setNoise(noise === n ? null : n)}
              >
                {t.noise[n]}
              </button>
            ))}
          </div>
        </section>
      )}

      <Button fullWidth onClick={finish}>
        {t.finish}
      </Button>
    </div>
  )
}
