import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../components/Button'
import { RadioGroup } from '../components/RadioGroup'
import { Select } from '../components/Select'
import { Spinner } from '../components/Spinner'
import { TextArea } from '../components/TextArea'
import { copy } from '../config/copy'
import { errorMessage } from '../lib/errorMessage'
import { listReportablePeople, reportUser, type Person } from '../services/safety'
import { useAuth } from '../state/authContext'
import './Settings.css'
import './Report.css'

const API_MAX = 500
const SEPARATOR = ': '

export function Report() {
  const t = copy.report
  const { user } = useAuth()
  const [people, setPeople] = useState<Person[] | null>(null)
  const [target, setTarget] = useState('')
  const [reason, setReason] = useState<string | null>(null)
  const [details, setDetails] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const meId = user?.id
  useEffect(() => {
    if (!meId) return
    let cancelled = false
    listReportablePeople(meId)
      .then((list) => !cancelled && setPeople(list))
      .catch((err) => {
        if (cancelled) return
        setPeople([])
        setError(errorMessage(err))
      })
    return () => {
      cancelled = true
    }
  }, [meId])

  // Keeps "reason: details" within the API limit
  const longestLabel = Math.max(...t.reasons.map((r) => r.label.length))
  const detailsMax = API_MAX - longestLabel - SEPARATOR.length
  const label = t.reasons.find((r) => r.value === reason)?.label
  const canSubmit = Boolean(target && label)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!label) return
    setError(null)
    setSending(true)
    const text = details.trim() ? `${label}${SEPARATOR}${details.trim()}` : label
    try {
      await reportUser(target, text)
      setSent(true)
    } catch (err) {
      setError(errorMessage(err))
      setSending(false)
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

      {sent ? (
        <p className="card" role="status">
          {t.sent}
        </p>
      ) : people === null ? (
        <Spinner />
      ) : (
        <form className="stack" onSubmit={submit}>
          <p className="report__note">{t.note}</p>
          <Select
            label={t.who}
            placeholder={people.length === 0 ? t.noPeople : t.whoPlaceholder}
            options={people.map((p) => ({ id: p.id, label: p.displayName }))}
            value={target}
            disabled={people.length === 0}
            onChange={(e) => setTarget(e.target.value)}
          />
          <RadioGroup legend={t.reason} name="report-reason" options={t.reasons} value={reason} onChange={setReason} />
          <TextArea
            label={t.details}
            optional
            placeholder={t.detailsPlaceholder}
            value={details}
            maxLength={detailsMax}
            onChange={(e) => setDetails(e.target.value)}
          />
          {error && (
            <p className="field__error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" fullWidth className="report__submit" loading={sending} disabled={!canSubmit}>
            {t.submit}
          </Button>
        </form>
      )}
    </div>
  )
}
