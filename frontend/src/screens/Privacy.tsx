import { Link } from 'react-router'
import { copy } from '../config/copy'
import './Settings.css'

export function Privacy() {
  const t = copy.privacy
  return (
    <div className="stack">
      <div className="settings__top">
        <Link to="/settings" className="icon-btn" aria-label={t.back}>
          ←
        </Link>
        <h1>{t.title}</h1>
      </div>
      <p className="card">{t.text}</p>
    </div>
  )
}
