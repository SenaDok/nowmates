import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../../components/Button'
import { buttonClass } from '../../components/buttonClass'
import { copy } from '../../config/copy'
import { plans } from '../../config/plans'
import { listMyDeals } from '../../services/deals'
import { isPartner } from '../../services/partner'
import { useBusiness } from './useBusiness'
import './Business.css'

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
const PILL = { active: 'pill--green', endsSoon: 'pill--amber', ended: '' } as const

export function BusinessHome() {
  const t = copy.business
  const business = useBusiness()
  const navigate = useNavigate()
  const userId = business?.user.id
  const deals = useMemo(() => (userId ? listMyDeals(userId) : []), [userId])
  if (!business) return null
  const partner = isPartner(business.user.id)

  return (
    <div className="stack">
      <div className="biz__top">
        <div>
          <h1>{business.name}</h1>
          <p className="biz__meta">{[business.category, business.address].filter(Boolean).join(' · ')}</p>
        </div>
        <span className="pill pill--accent">{partner ? t.badge.partner : t.badge.free}</span>
      </div>

      <section>
        <h2 className="biz__label">{t.dealsTitle}</h2>
        {deals.length === 0 ? (
          <p className="muted">{t.noDeals}</p>
        ) : (
          <ul className="biz__list">
            {deals.map((deal) => (
              <li key={deal.id} className="biz__deal">
                <div className="biz__deal-top">
                  <h3>{deal.title}</h3>
                  <span className={`pill ${PILL[deal.status]}`}>{t.status[deal.status]}</span>
                </div>
                <p>{t.validUntil(dateFormat.format(deal.validUntil))}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {partner ? (
        <Link to="/business/deal" className={buttonClass({ fullWidth: true })}>
          {t.postDeal}
        </Link>
      ) : (
        <div className="biz__box">
          <h2>{t.becomePartnerTitle}</h2>
          <Button fullWidth onClick={() => navigate('/business/partner')}>
            {t.subscribe(plans.partner.price)}
          </Button>
        </div>
      )}
    </div>
  )
}
