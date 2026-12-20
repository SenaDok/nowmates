import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { FieldLabel } from './FieldLabel'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  /** Adds a grey "(optional)" after the label. */
  optional?: boolean
  hint?: string
  error?: string
  /** Content placed inside the input on the right, e.g. a show/hide password button. */
  trailing?: ReactNode
}

export function TextField({ label, optional, hint, error, trailing, ...inputProps }: TextFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        <FieldLabel text={label} optional={optional} />
      </label>
      {hint && (
        <p id={hintId} className="field__hint">
          {hint}
        </p>
      )}
      <div className={trailing ? 'field__control field__control--trailing' : 'field__control'}>
        <input
          id={id}
          className="field__input"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...inputProps}
        />
        {trailing && <div className="field__trailing">{trailing}</div>}
      </div>
      {error && (
        <p id={errorId} className="field__error">
          {error}
        </p>
      )}
    </div>
  )
}
