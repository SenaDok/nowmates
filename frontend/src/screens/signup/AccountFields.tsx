import { useState, type ChangeEvent } from 'react'
import { Button } from '../../components/Button'
import { TextField } from '../../components/TextField'
import { copy } from '../../config/copy'
import { limits } from '../../config/limits'
import type { AccountFields as AccountValues } from '../../services/signup'
import type { FieldErrors } from '../../lib/validation'

interface AccountFieldsProps {
  kind: 'person' | 'business'
  values: AccountValues
  onChange: (values: AccountValues) => void
  errors: FieldErrors<'name' | 'email' | 'password'>
}

/** Step 1 of both flows. */
export function AccountFields({ kind, values, onChange, errors }: AccountFieldsProps) {
  const f = copy.signup.fields
  const [showPassword, setShowPassword] = useState(false)
  const set = (key: keyof AccountValues) => (e: ChangeEvent<HTMLInputElement>) =>
    onChange({ ...values, [key]: e.target.value })

  return (
    <>
      <TextField
        label={kind === 'person' ? f.name : f.businessName}
        name={kind === 'person' ? 'name' : 'organization'}
        autoComplete={kind === 'person' ? 'name' : 'organization'}
        maxLength={limits.displayNameMax}
        value={values.name}
        onChange={set('name')}
        error={errors.name}
      />
      <TextField
        label={f.email}
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={limits.emailMax}
        value={values.email}
        onChange={set('email')}
        error={errors.email}
      />
      <TextField
        label={f.password}
        type={showPassword ? 'text' : 'password'}
        name="new-password"
        autoComplete="new-password"
        maxLength={limits.passwordMax}
        value={values.password}
        onChange={set('password')}
        error={errors.password}
        trailing={
          <Button variant="ghost" size="small" onClick={() => setShowPassword((v) => !v)} aria-pressed={showPassword}>
            {showPassword ? copy.signup.hidePassword : copy.signup.showPassword}
          </Button>
        }
      />
    </>
  )
}
