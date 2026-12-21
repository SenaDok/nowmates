import { useState } from 'react'
import { AreaField } from '../../components/AreaField'
import { AvatarPicker } from '../../components/AvatarPicker'
import { InterestPicker } from '../../components/InterestPicker'
import { RadioGroup } from '../../components/RadioGroup'
import { TextArea } from '../../components/TextArea'
import { TextField } from '../../components/TextField'
import { copy } from '../../config/copy'
import { limits } from '../../config/limits'
import { validateAccount, validateArea, validateInterests } from '../../lib/validation'
import type { Area, Gender, Picture } from '../../services/localProfile'
import { signUpPerson, type AccountFields as AccountValues } from '../../services/signup'
import { AccountFields } from './AccountFields'
import { StepLayout } from './StepLayout'
import { useSignupFlow } from './useSignupFlow'

const TOTAL_STEPS = 3
const GENDERS: readonly Gender[] = ['male', 'female', 'other']

export function PersonSignup({ active }: { active: boolean }) {
  const f = copy.signup.fields
  const flow = useSignupFlow(active)

  const [account, setAccount] = useState<AccountValues>({ name: '', email: '', password: '' })
  const [gender, setGender] = useState<Gender | null>(null)
  const [profession, setProfession] = useState('')
  const [aboutMe, setAboutMe] = useState('')
  const [picture, setPicture] = useState<Picture | null>(null)
  const [interestIds, setInterestIds] = useState<string[]>([])
  const [area, setArea] = useState<Area>({})

  const handleSubmit = () => {
    if (flow.step === 0) flow.next(validateAccount(account, 'person'))
    else if (flow.step === 1) flow.next({ gender: gender ? undefined : copy.signup.errors.genderRequired })
    else
      void flow.submit({ ...validateInterests(interestIds), ...validateArea(area) }, (options) =>
        signUpPerson({ ...account, gender: gender!, profession, aboutMe, picture, interestIds, area }, options),
      )
  }

  return (
    <StepLayout
      step={flow.step}
      total={TOTAL_STEPS}
      onBack={flow.back}
      onSubmit={handleSubmit}
      submitting={flow.submitting}
      formError={flow.formError}
      errorFocusSignal={flow.errorFocusSignal}
    >
      {flow.step === 0 && <AccountFields kind="person" values={account} onChange={setAccount} errors={flow.errors} />}

      {flow.step === 1 && (
        <>
          <RadioGroup
            legend={f.gender}
            name="gender"
            options={GENDERS.map((value) => ({ value, label: f.genderOptions[value] }))}
            value={gender}
            onChange={setGender}
            error={flow.errors.gender}
          />
          <TextField
            label={f.profession}
            optional
            name="profession"
            autoComplete="organization-title"
            maxLength={limits.professionMax}
            value={profession}
            onChange={(e) => setProfession(e.target.value)}
          />
          <TextArea
            label={f.aboutMe}
            optional
            name="about"
            maxLength={limits.aboutMeMax}
            value={aboutMe}
            onChange={(e) => setAboutMe(e.target.value)}
          />
          <AvatarPicker value={picture} onChange={setPicture} name={account.name} />
        </>
      )}

      {flow.step === 2 && (
        <>
          <InterestPicker value={interestIds} onChange={setInterestIds} error={flow.errors.interests} />
          <AreaField value={area} onChange={setArea} error={flow.errors.area} />
        </>
      )}
    </StepLayout>
  )
}
