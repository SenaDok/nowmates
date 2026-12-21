import { Link } from 'react-router'
import { copy } from '../config/copy'
import './Settings.css'

export function Help() {
  const t = copy.help
  return (
    <div className="stack">
      <div className="settings__top">
        <Link to="/settings" className="icon-btn" aria-label={t.back}>
          ←
        </Link>
        <h1>{t.title}</h1>
      </div>
      <div className="settings__group">
        {t.items.map((item) => (
          <details key={item.q} className="settings__row settings__row--stack">
            <summary className="settings__grow">{item.q}</summary>
            <p className="muted">{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  )
}
