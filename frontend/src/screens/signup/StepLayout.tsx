import { useEffect, useRef, type FormEvent, type ReactNode } from 'react'
import { Button } from '../../components/Button'
import { ProgressBar } from '../../components/ProgressBar'
import { copy } from '../../config/copy'

interface StepLayoutProps {
  /** 0-based */
  step: number
  total: number
  onBack: () => void
  /** Called on Next / Create account. */
  onSubmit: () => void
  submitting: boolean
  formError: string | null
  /** Increase to move focus to the first invalid field. */
  errorFocusSignal: number
  children: ReactNode
}

/** Progress bar, the current step's fields, and Back / Next buttons. */
export function StepLayout({ step, total, onBack, onSubmit, submitting, formError, errorFocusSignal, children }: StepLayoutProps) {
  const t = copy.signup
  const formRef = useRef<HTMLFormElement>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const previousStep = useRef(step)
  const isLast = step === total - 1

  // Moving to another step: start reading from the progress bar
  useEffect(() => {
    if (previousStep.current === step) return
    previousStep.current = step
    topRef.current?.focus()
  }, [step])

  useEffect(() => {
    if (errorFocusSignal === 0) return
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [errorFocusSignal])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!submitting) onSubmit()
  }

  return (
    <form ref={formRef} className="card stack" onSubmit={handleSubmit} noValidate>
      <div ref={topRef} tabIndex={-1} className="signup__top">
        <ProgressBar step={step + 1} total={total} />
      </div>

      <div role="alert" aria-live="assertive">
        {formError && <p className="alert alert--error">{formError}</p>}
      </div>

      {children}

      <div className="signup__actions">
        {step > 0 && (
          <Button variant="secondary" onClick={onBack} disabled={submitting}>
            {t.back}
          </Button>
        )}
        <Button type="submit" loading={submitting} className="signup__next">
          {isLast ? (submitting ? t.submitting : t.submit) : t.next}
        </Button>
      </div>
    </form>
  )
}
