import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate, type Location } from 'react-router'
import { Button } from '../components/Button'
import { TextField } from '../components/TextField'
import { copy } from '../config/copy'
import { limits } from '../config/limits'
import { errorMessage } from '../lib/errorMessage'
import { isValidEmail } from '../lib/validation'
import { useAuth } from '../state/authContext'
import './Login.css'

interface FieldErrors {
  email?: string
  password?: string
}

function validate(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {}
  if (!email.trim()) errors.email = copy.login.errors.emailRequired
  else if (!isValidEmail(email)) errors.email = copy.login.errors.emailInvalid
  if (!password) errors.password = copy.login.errors.passwordRequired
  return errors
}

export function Login() {
  const { status, login, sessionExpired } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: Location } | null)?.from
  const target = from ? `${from.pathname}${from.search}${from.hash}` : '/home'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (status === 'signedIn' && !submitting) return <Navigate to={target} replace />

  const t = copy.login

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    const errors = validate(email, password)
    setFieldErrors(errors)
    setFormError(null)
    if (errors.email || errors.password) return

    setSubmitting(true)
    try {
      await login(email, password)
      navigate(target, { replace: true })
    } catch (err) {
      setFormError(errorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-page__intro">
        <h1>{t.title}</h1>
        <p className="muted">{t.subtitle}</p>
      </div>

      <form className="card stack" onSubmit={handleSubmit} noValidate>
        {sessionExpired && !formError && (
          <p className="alert alert--info" role="status">
            {t.sessionExpired}
          </p>
        )}
        <div role="alert" aria-live="assertive">
          {formError && <p className="alert alert--error">{formError}</p>}
        </div>

        <TextField
          label={t.email}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={limits.emailMax}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
        />

        <TextField
          label={t.password}
          type={showPassword ? 'text' : 'password'}
          name="password"
          autoComplete="current-password"
          maxLength={limits.passwordMax}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          trailing={
            <Button
              variant="ghost"
              size="small"
              onClick={() => setShowPassword((v) => !v)}
              aria-pressed={showPassword}
            >
              {showPassword ? t.hidePassword : t.showPassword}
            </Button>
          }
        />

        <Button type="submit" fullWidth loading={submitting}>
          {submitting ? t.submitting : t.submit}
        </Button>
      </form>

      <p className="auth-page__switch muted">
        {t.noAccount} <Link to="/signup">{t.signUpLink}</Link>
      </p>
    </div>
  )
}
