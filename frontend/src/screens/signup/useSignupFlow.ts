import { useRef, useState } from 'react'
import { errorMessage } from '../../lib/errorMessage'
import { hasErrors } from '../../lib/validation'
import { ApiError } from '../../services/apiClient'
import type { SignupOptions } from '../../services/signup'
import type { User } from '../../services/types'
import { useAuth } from '../../state/authContext'

type Errors = Record<string, string | undefined>

/** Step navigation, errors and submitting, shared by the person and business flows. */
export function useSignupFlow(active: boolean) {
  const { refresh } = useAuth()
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errorFocusSignal, setErrorFocusSignal] = useState(0)
  // Set once the account exists, so a retry after a later failure doesn't register twice
  const registeredUser = useRef<User | null>(null)

  // Switching to this account type starts at step 1 (state adjusted during render, no effect needed)
  const [wasActive, setWasActive] = useState(active)
  if (active !== wasActive) {
    setWasActive(active)
    if (active) setStep(0)
  }

  const check = (stepErrors: Errors): boolean => {
    setErrors(stepErrors)
    setFormError(null)
    if (hasErrors(stepErrors)) {
      setErrorFocusSignal((n) => n + 1)
      return false
    }
    return true
  }

  const next = (stepErrors: Errors) => {
    if (check(stepErrors)) setStep((s) => s + 1)
  }

  const back = () => {
    setErrors({})
    setFormError(null)
    setStep((s) => Math.max(0, s - 1))
  }

  const submit = async (stepErrors: Errors, run: (options: SignupOptions) => Promise<User>) => {
    if (!check(stepErrors)) return
    setSubmitting(true)
    try {
      await run({
        existingUser: registeredUser.current,
        onRegistered: (user) => {
          registeredUser.current = user
        },
      })
      // Signed in now: the sign-up screen redirects to /home
      await refresh()
    } catch (err) {
      setSubmitting(false)
      if (err instanceof ApiError && err.code === 'EMAIL_TAKEN') {
        setStep(0)
        setErrors({ email: errorMessage(err) })
        setErrorFocusSignal((n) => n + 1)
      } else {
        setFormError(errorMessage(err))
      }
    }
  }

  return { step, errors, formError, submitting, errorFocusSignal, next, back, submit }
}
