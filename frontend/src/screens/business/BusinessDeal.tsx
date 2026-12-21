import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Button } from '../../components/Button'
import { TextArea } from '../../components/TextArea'
import { TextField } from '../../components/TextField'
import { copy } from '../../config/copy'
import { limits } from '../../config/limits'
import { errorMessage } from '../../lib/errorMessage'
import { postDeal } from '../../services/deals'
import { isPartner } from '../../services/partner'
import { useAuth } from '../../state/authContext'
import './Business.css'

function todayValue(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function BusinessDeal() {
  const t = copy.business.deal
  const { user } = useAuth()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [validUntil, setValidUntil] = useState('')
  const [errors, setErrors] = useState<{ title?: string; description?: string; validUntil?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)

  // Only Partners can post deals
  if (!user || !isPartner(user.id)) return <Navigate to="/business/partner" replace />

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next: typeof errors = {}
    if (!title.trim()) next.title = t.errors.titleRequired
    if (!description.trim()) next.description = t.errors.descriptionRequired
    if (!validUntil) next.validUntil = t.errors.dateRequired
    else if (validUntil < todayValue()) next.validUntil = t.errors.datePast
    setErrors(next)
    setFormError(null)
    if (next.title || next.description || next.validUntil) return
    try {
      postDeal(user, { title, description, validUntil })
      navigate('/business', { replace: true })
    } catch (err) {
      setFormError(errorMessage(err))
    }
  }

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <div className="biz__top">
        <Link to="/business" className="icon-btn" aria-label={copy.business.back}>
          ←
        </Link>
        <h1>{t.title}</h1>
      </div>
      <p className="biz__info">{t.info}</p>
      <TextField
        label={t.dealTitle}
        maxLength={limits.dealTitleMax}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        error={errors.title}
      />
      <TextArea
        label={t.description}
        maxLength={limits.dealDescriptionMax}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        error={errors.description}
      />
      <TextField
        label={t.validUntil}
        type="date"
        min={todayValue()}
        value={validUntil}
        onChange={(e) => setValidUntil(e.target.value)}
        error={errors.validUntil}
      />
      <p className="biz__expiry">{t.expiry}</p>
      <Button type="submit" fullWidth>
        {t.submit}
      </Button>
      {formError && (
        <p className="field__error" role="alert">
          {formError}
        </p>
      )}
    </form>
  )
}
