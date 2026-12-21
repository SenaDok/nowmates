import { useId } from 'react'

interface SegmentedSwitchProps<T extends string> {
  label: string
  options: readonly { value: T; label: string; icon?: string }[]
  value: T
  onChange: (value: T) => void
}

/** A two-or-more way switch. Built on radio buttons, so arrow keys work. */
export function SegmentedSwitch<T extends string>({ label, options, value, onChange }: SegmentedSwitchProps<T>) {
  const name = useId()
  return (
    <fieldset className="segmented">
      <legend className="visually-hidden">{label}</legend>
      {options.map((option) => (
        <label key={option.value} className="segmented__option">
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span>
            {option.icon && <span aria-hidden="true">{option.icon} </span>}
            {option.label}
          </span>
        </label>
      ))}
    </fieldset>
  )
}
