import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { PersonAvatar } from '../components/PersonAvatar'
import { Spinner } from '../components/Spinner'
import { categoryIcons } from '../config/categoryIcons'
import { copy } from '../config/copy'
import { limits } from '../config/limits'
import { listMyHistory } from '../services/hangouts'
import { getLocalProfile } from '../services/localProfile'
import { isPremium } from '../services/premium'
import type { Hangout } from '../services/types'
import { useAuth } from '../state/authContext'
import './Profile.css'

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })

export function Profile() {
  const t = copy.profile
  const { user } = useAuth()
  const [hangouts, setHangouts] = useState<Hangout[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    listMyHistory()
      .then((list) => !cancelled && setHangouts(list))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [])

  if (!user) return null
  const local = getLocalProfile(user.id)
  const person = local?.accountType === 'person' ? local : null
  const firstName = user.displayName.trim().split(/\s+/)[0]
  const subtitle = [person?.profession, person?.area.label].filter(Boolean).join(' · ')
  const joined = hangouts?.filter((h) => h.joined && !h.isHost).length ?? 0
  const posted = hangouts?.filter((h) => h.isHost).length ?? 0

  return (
    <div className="profile stack">
      <div className="profile__top">
        <Link to="/settings" className="icon-btn" aria-label={t.settings}>
          ⚙️
        </Link>
      </div>

      <div className="profile__hero">
        <PersonAvatar id={user.id} name={user.displayName} picture={person?.picture} size={68} />
        <div>
          <h1>
            {firstName} {isPremium(user.id) && <span className="pill pill--amber">{t.premiumBadge}</span>}
          </h1>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
      </div>

      <div className="profile__stats">
        <div className="profile__stat">
          <div className="profile__stat-num">{joined}</div>
          <div className="profile__stat-label">{t.stats.joined}</div>
        </div>
        <div className="profile__stat">
          <div className="profile__stat-num">{posted}</div>
          <div className="profile__stat-label">{t.stats.posted}</div>
        </div>
      </div>

      <section>
        <h2 className="profile__label">
          {t.interests}
          <Link to="/interests">{t.edit}</Link>
        </h2>
        <ul className="profile__chips">
          {user.interests.map((i) => (
            <li key={i.id} className="profile__chip">
              {categoryIcons[i.slug] ? `${categoryIcons[i.slug]} ` : ''}
              {i.name}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="profile__label">{t.recent}</h2>
        {failed ? (
          <p className="muted">{t.loadError}</p>
        ) : hangouts === null ? (
          <Spinner label={copy.common.loading} />
        ) : hangouts.length === 0 ? (
          <p className="muted">{t.none}</p>
        ) : (
          <ul className="profile__history">
            {hangouts.slice(0, limits.recentHangouts).map((h) => (
              <li key={h.id}>
                <Link to={`/hangouts/${h.id}`} className="profile__item">
                  <span className="profile__emoji" aria-hidden="true">
                    {categoryIcons[h.interest.slug] ?? '📍'}
                  </span>
                  <span>
                    <span className="profile__item-title">{h.title}</span>
                    <span className="profile__item-meta">
                      {[h.meetingPoint, dateFormat.format(new Date(h.createdAt))].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
