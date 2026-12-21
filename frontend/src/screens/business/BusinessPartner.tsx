import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Button } from '../../components/Button'
import { copy } from '../../config/copy'
import { plans } from '../../config/plans'
import { errorMessage } from '../../lib/errorMessage'
import { isPartner, subscribePartner } from '../../services/partner'
import { useAuth } from '../../state/authContext'
import './Business.css'

export function BusinessPartner() {
  const t = copy.business
  const { user } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const { price, perks } = plans.partner

  if (user && isPartner(user.id)) return <Navigate to="/business" replace />

  const subscribe = () => {
    if (!user) return
    try {
      subscribePartner(user.id)
      navigate('/business', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <div className="stack">
      <div className="biz__top">
        <Link to="/business" className="icon-btn" aria-label={t.back}>
          ←
        </Link>
        <h1>{t.partner.title}</h1>
      </div>
      <div className="biz__hero">
        <h2>
          {plans.partner.name} <span className="biz__price">{price}</span> <small>{t.partner.perMonth}</small>
        </h2>
      </div>
      <ul className="biz__perks">
        {perks.map((perk) => (
          <li key={perk}>{perk}</li>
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
  )
}
