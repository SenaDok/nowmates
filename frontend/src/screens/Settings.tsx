import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../components/Button'
import { SegmentedSwitch } from '../components/SegmentedSwitch'
import { TextField } from '../components/TextField'
import { copy } from '../config/copy'
import { plans } from '../config/plans'
import { errorMessage } from '../lib/errorMessage'
import { deleteAccount, setNotificationsPaused } from '../services/account'
import { isPremium, unsubscribePremium } from '../services/premium'
import { useAuth } from '../state/authContext'
import { useTheme, type ThemePreference } from '../state/themeContext'
import './Settings.css'

const THEMES: ThemePreference[] = ['light', 'dark', 'system']

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="settings__label">{title}</h2>
      <div className="settings__group">{children}</div>
    </section>
  )
}

function LinkRow({ to, icon, label }: { to: string; icon: string; label: string }) {
  return (
    <Link to={to} className="settings__row">
      <span aria-hidden="true">{icon}</span>
      <span className="settings__grow">{label}</span>
      <span className="settings__chevron" aria-hidden="true">
        ›
      </span>
    </Link>
  )
}

export function Settings() {
  const t = copy.settings
  const { user, refresh, logout } = useAuth()
  const { preference, setPreference } = useTheme()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [premium, setPremium] = useState(() => (user ? isPremium(user.id) : false))
  const [paused, setPaused] = useState(user?.notificationsPaused ?? false)
  const [confirming, setConfirming] = useState(false)
  const [password, setPassword] = useState('')
  const [deleting, setDeleting] = useState(false)

  if (!user) return null

  const togglePause = async (next: boolean) => {
    setError(null)
    setPaused(next)
    try {
      await setNotificationsPaused(next)
      await refresh()
    } catch (err) {
      setPaused(!next)
      setError(errorMessage(err))
    }
  }

  const unsubscribe = () => {
    unsubscribePremium(user.id)
    setPremium(false)
  }

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  const confirmDelete = async () => {
    setError(null)
    setDeleting(true)
    try {
      await deleteAccount(user.id, password)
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
        <Link to="/profile" className="icon-btn" aria-label={t.back}>
          ←
        </Link>
        <h1>{t.title}</h1>
      </div>

      <Group title={t.account}>
        <LinkRow to="/interests" icon="✏️" label={t.editInterests} />
        <div className="settings__row settings__row--stack">
          <span className="settings__grow">{t.appearance}</span>
          <SegmentedSwitch
            label={t.appearance}
            value={preference}
            onChange={setPreference}
            options={THEMES.map((value) => ({ value, label: t.themes[value] }))}
          />
        </div>
        <label className="settings__row">
          <span aria-hidden="true">🔕</span>
          <span className="settings__grow">{t.pause}</span>
          <input type="checkbox" role="switch" checked={paused} onChange={(e) => togglePause(e.target.checked)} />
        </label>
        {premium ? (
          <button type="button" className="settings__row settings__row--amber" onClick={unsubscribe}>
            <span aria-hidden="true">⏸️</span>
            <span className="settings__grow">{t.unsubscribe}</span>
          </button>
        ) : (
          <Link to="/premium" className="settings__row">
            <span aria-hidden="true">👑</span>
            <span className="settings__grow">{t.upgrade(plans.premium.price)}</span>
          </Link>
        )}
      </Group>

      <Group title={t.safety}>
        <LinkRow to="/report" icon="🚩" label={t.report} />
        <LinkRow to="/blocked" icon="🚫" label={t.block} />
      </Group>

      <Group title={t.support}>
        <LinkRow to="/help" icon="❓" label={t.help} />
        <LinkRow to="/privacy" icon="📄" label={t.privacy} />
      </Group>

      <Group title={t.danger}>
        <button type="button" className="settings__row settings__row--amber" onClick={handleLogout}>
          <span aria-hidden="true">🚪</span>
          <span className="settings__grow">{t.logOut}</span>
        </button>
        <button type="button" className="settings__row settings__row--red" onClick={() => setConfirming(true)}>
          <span aria-hidden="true">🗑️</span>
          <span className="settings__grow">{t.deleteAccount}</span>
        </button>
      </Group>

      {confirming && (
        <div className="card stack" role="alertdialog" aria-label={t.deleteTitle}>
          <h2>{t.deleteTitle}</h2>
          <p className="muted">{t.deleteText}</p>
          <TextField
            label={t.password}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="settings__actions">
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              {t.cancel}
            </Button>
            <Button loading={deleting} disabled={!password} onClick={confirmDelete}>
              {t.deleteConfirm}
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
