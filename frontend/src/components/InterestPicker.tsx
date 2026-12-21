import { useEffect, useId, useState } from 'react'
import { copy } from '../config/copy'
import { limits } from '../config/limits'
import { listInterests } from '../services/interests'
import type { Interest } from '../services/types'
import { Button } from './Button'
import { Spinner } from './Spinner'

interface InterestPickerProps {
  value: string[]
  onChange: (ids: string[]) => void
  error?: string
}

/** Interest chips loaded from GET /interests. */
export function InterestPicker({ value, onChange, error }: InterestPickerProps) {
  const f = copy.signup.fields
  const id = useId()
  const [interests, setInterests] = useState<Interest[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    listInterests()
      .then((list) => !cancelled && setInterests(list))
      .catch(() => !cancelled && setLoadFailed(true))
    return () => {
      cancelled = true
    }
  }, [attempt])

  const toggle = (interestId: string) =>
    onChange(value.includes(interestId) ? value.filter((v) => v !== interestId) : [...value, interestId])

  return (
    <fieldset className="field fieldset" aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`}>
      <legend className="field__label">{f.interests}</legend>
      <p id={`${id}-hint`} className="field__hint">
        {f.interestsHint(limits.minInterests)}
      </p>

      {interests === null && !loadFailed && <Spinner label={copy.common.loading} />}
      {loadFailed && (
        <div className="inline-error">
          <p className="field__error">{f.interestsLoadError}</p>
          <Button
            variant="secondary"
            size="small"
            onClick={() => {
              setLoadFailed(false)
              setAttempt((n) => n + 1)
            }}
          >
            {copy.common.retry}
          </Button>
        </div>
      )}
      {interests && (
        <div className="chips">
          {interests.map((interest, i) => (
            <label key={interest.id} className="chip">
              <input
                type="checkbox"
                checked={value.includes(interest.id)}
                onChange={() => toggle(interest.id)}
                aria-invalid={error && i === 0 ? true : undefined}
              />
              <span>{interest.name}</span>
            </label>
          ))}
        </div>
      )}

      {error && (
        <p id={`${id}-error`} className="field__error">
          {error}
        </p>
      )}
    </fieldset>
  )
}
