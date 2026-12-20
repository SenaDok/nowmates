import { copy } from '../config/copy'
import { ApiError } from '../services/apiClient'

/** Turns any thrown value into a friendly sentence for the user. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return copy.apiErrors[err.code] ?? copy.apiErrors.fallback
  return copy.apiErrors.fallback
}
