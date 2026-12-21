import { useId, type TextareaHTMLAttributes } from 'react'
import { FieldLabel } from './FieldLabel'

interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'maxLength' | 'value'> {
  label: string
  optional?: boolean
  value: string
  /** Hard limit, shown as a counter like "42 / 150". */
  maxLength: number
  error?: string
}

export function TextArea({ label, optional, value, maxLength, error, rows = 3, ...rest }: TextAreaProps) {
  const id = useId()
  const counterId = `${id}-counter`
  const errorId = `${id}-error`
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        <FieldLabel text={label} optional={optional} />
      </label>
      <textarea
        id={id}
        className="field__input field__textarea"
        rows={rows}
        value={value}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={[counterId, error && errorId].filter(Boolean).join(' ')}
        {...rest}
      />
      <div className="field__footer">
        {error ? (
          <p id={errorId} className="field__error">
            {error}
          </p>
        ) : (
          <span />
        )}
        <span id={counterId} className="field__counter">
          {value.length} / {maxLength}
        </span>
      </div>
    </div>
  )
}
