import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../../components/Button'
import { Select } from '../../components/Select'
import { TextArea } from '../../components/TextArea'
import { TextField } from '../../components/TextField'
import { businessCategories, type BusinessCategoryId } from '../../config/businessCategories'
import { copy } from '../../config/copy'
import { limits } from '../../config/limits'
import { errorMessage } from '../../lib/errorMessage'
import { deleteAccount } from '../../services/account'
import { updateBusinessProfile } from '../../services/localProfile'
import { isPartner, unsubscribePartner } from '../../services/partner'
import { useAuth } from '../../state/authContext'
import '../Settings.css'
import './Business.css'
import { useBusiness } from './useBusiness'

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="settings__label">{title}</h2>
      <div className="settings__group">{children}</div>
    </section>
  )
}

export function BusinessSettings() {
  const t = copy.business.settings
  const s = copy.settings
  const business = useBusiness()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(business?.name ?? '')
  const [category, setCategory] = useState<BusinessCategoryId | ''>(business?.categoryId ?? '')
  const [address, setAddress] = useState(business?.address ?? '')
  const [description, setDescription] = useState(business?.description ?? '')
  const [errors, setErrors] = useState<{ name?: string; category?: string; address?: string }>({})
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [partner, setPartner] = useState(() => (business ? isPartner(business.user.id) : false))
  const [confirming, setConfirming] = useState(false)
  const [password, setPassword] = useState('')
  const [deleting, setDeleting] = useState(false)

  if (!business) return null
  const userId = business.user.id

  const save = (event: FormEvent) => {
    event.preventDefault()
    const next: typeof errors = {}
    if (!name.trim()) next.name = t.errors.nameRequired
    if (!category) next.category = t.errors.categoryRequired
    if (!address.trim()) next.address = t.errors.addressRequired
    setErrors(next)
    setSaved(false)
    setError(null)
    if (next.name || next.category || next.address) return
    try {
      updateBusinessProfile(userId, { name, category: category as BusinessCategoryId, address, description })
      setSaved(true)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const unsubscribe = () => {
    unsubscribePartner(userId)
    setPartner(false)
  }

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  const confirmDelete = async () => {
    setError(null)
    setDeleting(true)
    try {
      await deleteAccount(userId, password)
      logout()
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setDeleting(false)
    }
  }

  return (
    <div className="settings stack">
      <div className="settings__top">
        <h1>{t.title}</h1>
      </div>

      <form className="stack" onSubmit={save} noValidate>
        <h2 className="settings__label">{t.details}</h2>
        <TextField
          label={t.name}
          maxLength={limits.displayNameMax}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
        />
        <Select
          label={t.category}
          placeholder={t.categoryPlaceholder}
          options={businessCategories}
          value={category}
          onChange={(e) => setCategory(e.target.value as BusinessCategoryId)}
          error={errors.category}
        />
        <TextField
          label={t.address}
          maxLength={limits.addressMax}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          error={errors.address}
        />
        <TextArea
          label={t.description}
          optional
          maxLength={limits.businessDescriptionMax}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Button type="submit" fullWidth>
          {t.save}
        </Button>
        {saved && <p role="status">{t.saved}</p>}
      </form>

      {partner && (
        <Group title={t.subscription}>
          <button type="button" className="settings__row settings__row--amber" onClick={unsubscribe}>
            <span aria-hidden="true">⏸️</span>
            <span className="settings__grow">{t.unsubscribe}</span>
          </button>
        </Group>
      )}

      <Group title={s.danger}>
        <button type="button" className="settings__row settings__row--amber" onClick={handleLogout}>
          <span aria-hidden="true">🚪</span>
          <span className="settings__grow">{s.logOut}</span>
        </button>
        <button type="button" className="settings__row settings__row--red" onClick={() => setConfirming(true)}>
          <span aria-hidden="true">🗑️</span>
          <span className="settings__grow">{s.deleteAccount}</span>
        </button>
      </Group>

      {confirming && (
        <div className="card stack" role="alertdialog" aria-label={s.deleteTitle}>
          <h2>{s.deleteTitle}</h2>
          <p className="muted">{s.deleteText}</p>
          <TextField
            label={s.password}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="settings__actions">
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              {s.cancel}
            </Button>
            <Button loading={deleting} disabled={!password} onClick={confirmDelete}>
              {s.deleteConfirm}
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
