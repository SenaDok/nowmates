import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../components/Button'
import { copy } from '../config/copy'
import { listActiveDeals, type Deal } from '../services/deals'
import { isPremium } from '../services/premium'
import { useAuth } from '../state/authContext'
import './Deals.css'

const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })

export function Deals() {
  const t = copy.deals
  const { user } = useAuth()
  const navigate = useNavigate()
  const premium = user ? isPremium(user.id) : false
  const [deals, setDeals] = useState<Deal[] | null>(null)

  useEffect(() => {
    if (!premium) return
    let cancelled = false
    listActiveDeals().then((list) => !cancelled && setDeals(list))
    return () => {
      cancelled = true
    }
  }, [premium])

  return (
    <div className="deals stack">
      <div className="deals__top">
        <h1>{t.title}</h1>
        {premium && <span className="pill pill--accent">{t.badge}</span>}
      </div>

      {!premium && (
        <div className="deals__locked">
          <div className="deals__crown" aria-hidden="true">
            👑
          </div>
          <h2>{t.lockedTitle}</h2>
          <p>{t.lockedText}</p>
          <Button fullWidth onClick={() => navigate('/premium')}>
            {t.upgrade}
          </Button>
        </div>
      )}

      {premium && deals && (
        <section>
          <h2 className="deals__label">{t.active(deals.length)}</h2>
          <ul className="deals__list">
            {deals.map((deal) => (
              <li key={deal.id} className="deal-card">
                <div className="deal-card__top">
                  <div className="deal-card__icon" aria-hidden="true">
                    {deal.icon}
                  </div>
                  <div>
                    <h3>{deal.business}</h3>
                    <span className={`pill ${deal.status === 'active' ? 'pill--green' : 'pill--amber'}`}>
                      {t.status[deal.status]}
                    </span>
                  </div>
                </div>
                <p className="deal-card__text">{deal.text}</p>
                <p className="deal-card__expiry">{deal.validUntil.toDateString() === new Date().toDateString()
                    ? t.validUntil(timeFormat.format(deal.validUntil))
                    : t.validUntilOn(dateFormat.format(deal.validUntil))}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
