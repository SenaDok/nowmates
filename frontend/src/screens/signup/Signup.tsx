import { Navigate, useSearchParams } from 'react-router'
import { SegmentedSwitch } from '../../components/SegmentedSwitch'
import { copy } from '../../config/copy'
import { useAuth } from '../../state/authContext'
import { BusinessSignup } from './BusinessSignup'
import { PersonSignup } from './PersonSignup'
import './Signup.css'

type AccountType = 'person' | 'business'

export function Signup() {
  const { status } = useAuth()
  const [params, setParams] = useSearchParams()
  const type: AccountType = params.get('type') === 'business' ? 'business' : 'person'
  const { person, business } = copy.accountTypes

  if (status === 'signedIn') return <Navigate to="/home" replace />

  return (
    <div className="auth-page signup">
      <h1 className="visually-hidden">{copy.signup.title}</h1>
      <SegmentedSwitch<AccountType>
        label={copy.signup.switchLabel}
        options={[
          { value: 'person', label: person.label, icon: person.icon },
          { value: 'business', label: business.label, icon: business.icon },
        ]}
        value={type}
        onChange={(next) => setParams(next === 'business' ? { type: 'business' } : {}, { replace: true })}
      />
      {/* Both flows stay mounted so each keeps what was typed when switching back and forth */}
      <div hidden={type !== 'person'} data-flow="person">
        <PersonSignup active={type === 'person'} />
      </div>
      <div hidden={type !== 'business'} data-flow="business">
        <BusinessSignup active={type === 'business'} />
      </div>
    </div>
  )
}
