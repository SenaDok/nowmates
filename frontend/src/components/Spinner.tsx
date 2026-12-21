interface SpinnerProps {
  size?: 'normal' | 'large'
  /** Read by screen readers. Leave out when the surrounding text already says what is happening. */
  label?: string
}

export function Spinner({ size = 'normal', label }: SpinnerProps) {
  return (
    <span role={label ? 'status' : undefined} className="spinner-wrap">
      <span className={size === 'large' ? 'spinner spinner--large' : 'spinner'} aria-hidden="true" />
      {label && <span className="visually-hidden">{label}</span>}
    </span>
  )
}
