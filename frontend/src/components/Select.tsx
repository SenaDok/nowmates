import { useId, type SelectHTMLAttributes } from 'react'
import { FieldLabel } from './FieldLabel'

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string
  optional?: boolean
  placeholder: string
  options: readonly { id: string; label: string }[]
  error?: string
}

export function Select({ label, optional, placeholder, options, error, ...rest }: SelectProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        <FieldLabel text={label} optional={optional} />
      </label>
      <select
        id={id}
        className="field__input field__select"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className="field__error">
          {error}
        </p>
      )}
    </div>
  )
}
