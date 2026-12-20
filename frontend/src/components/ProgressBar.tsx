import { copy } from '../config/copy'

/** "Step X of N" with a filled bar. `step` starts at 1. */
export function ProgressBar({ step, total }: { step: number; total: number }) {
  const label = copy.signup.progress(step, total)
  return (
    <div className="progress">
      <p className="progress__label">{label}</p>
      <div
        className="progress__track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
      >
        <div className="progress__fill" style={{ width: `${(step / total) * 100}%` }} />
      </div>
    </div>
  )
}
