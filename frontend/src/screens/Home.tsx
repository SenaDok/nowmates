import { copy } from '../config/copy'
import { useAuth } from '../state/authContext'

/** Placeholder until the real Home (list, map, filters) is built. */
export function Home() {
  const { user } = useAuth()
  const firstName = user?.displayName.trim().split(/\s+/)[0] ?? ''

  return (
    <div className="stack">
      <h1>{copy.home.greeting(firstName)}</h1>
      <p className="muted">{copy.home.placeholder}</p>
    </div>
  )
}
