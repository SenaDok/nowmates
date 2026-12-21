import { useId } from 'react'
import { FieldLabel } from './FieldLabel'

interface RadioGroupProps<T extends string> {
  legend: string
  name: string
  options: readonly { value: T; label: string }[]
  value: T | null
  onChange: (value: T) => void
  hint?: string
  error?: string
  optional?: boolean
}

/** Radio buttons shown as pill-shaped choices. */
export function RadioGroup<T extends string>({ legend, name, options, value, onChange, hint, error, optional }: RadioGroupProps<T>) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined
  return (
    <fieldset className="field fieldset" aria-describedby={describedBy}>
      <legend className="field__label">
        <FieldLabel text={legend} optional={optional} />
      </legend>
      {hint && (
        <p id={hintId} className="field__hint">
          {hint}
        </p>
      )}
      <div className="choice-row">
        {options.map((option, i) => (
          <label key={option.value} className="choice">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              // Lets the form focus the group when it has an error
              aria-invalid={error && i === 0 ? true : undefined}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="field__error">
          {error}
        </p>
      )}
    </fieldset>
  )
}
