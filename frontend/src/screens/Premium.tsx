import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../components/Button'
import { copy } from '../config/copy'
import { plans } from '../config/plans'
import { errorMessage } from '../lib/errorMessage'
import { subscribePremium } from '../services/premium'
import { useAuth } from '../state/authContext'
import './Premium.css'

export function Premium() {
  const t = copy.premium
  const { user } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const { name, price } = plans.premium

  const subscribe = () => {
    if (!user) return
    try {
      subscribePremium(user.id)
      navigate('/deals', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <div className="premium stack">
      <div className="premium__hero">
        <Link to="/deals" className="premium__back" aria-label={t.back}>
          ←
        </Link>
        <h1>{t.title}</h1>
        <p>{t.subtitle}</p>
      </div>

      <div className="premium__card">
        <h2>
          {t.plan(name)} <span className="premium__price">{price}</span> <small>{t.perMonth}</small>
        </h2>
        <ul>
          {t.features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
        <Button fullWidth onClick={subscribe}>
          {t.subscribe(price)}
        </Button>
        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
