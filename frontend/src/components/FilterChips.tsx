import { useId } from 'react'

interface FilterChipsProps {
  label: string
  options: readonly { id: string; label: string }[]
  value: string
  onChange: (id: string) => void
}

/** A single-choice row of chips (radio buttons underneath). */
export function FilterChips({ label, options, value, onChange }: FilterChipsProps) {
  const name = useId()
  return (
    <fieldset className="fieldset filter-chips">
      <legend className="visually-hidden">{label}</legend>
      <div className="chips">
        {options.map((option) => (
          <label key={option.id} className="chip">
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={value === option.id}
              onChange={() => onChange(option.id)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
