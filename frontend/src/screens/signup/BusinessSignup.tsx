import { useState } from 'react'
import { ImageUpload } from '../../components/ImageUpload'
import { Select } from '../../components/Select'
import { TextArea } from '../../components/TextArea'
import { TextField } from '../../components/TextField'
import { businessCategories, type BusinessCategoryId } from '../../config/businessCategories'
import { copy } from '../../config/copy'
import { limits } from '../../config/limits'
import { validateAccount } from '../../lib/validation'
import { signUpBusiness, type AccountFields as AccountValues } from '../../services/signup'
import { AccountFields } from './AccountFields'
import { StepLayout } from './StepLayout'
import { useSignupFlow } from './useSignupFlow'

const TOTAL_STEPS = 2

export function BusinessSignup({ active }: { active: boolean }) {
  const f = copy.signup.fields
  const e = copy.signup.errors
  const flow = useSignupFlow(active)

  const [account, setAccount] = useState<AccountValues>({ name: '', email: '', password: '' })
  const [category, setCategory] = useState<BusinessCategoryId | ''>('')
  const [address, setAddress] = useState('')
  const [description, setDescription] = useState('')
  const [logo, setLogo] = useState<string | null>(null)

  const handleSubmit = () => {
    if (flow.step === 0) {
      flow.next(validateAccount(account, 'business'))
      return
    }
    const placeErrors = {
      category: category ? undefined : e.categoryRequired,
      address: address.trim() ? undefined : e.addressRequired,
    }
    void flow.submit(placeErrors, (options) =>
      signUpBusiness(
        { ...account, category: category as BusinessCategoryId, address, description, logoDataUrl: logo },
        options,
      ),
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
      {flow.step === 0 && <AccountFields kind="business" values={account} onChange={setAccount} errors={flow.errors} />}

      {flow.step === 1 && (
        <>
          <Select
            label={f.category}
            name="category"
            placeholder={f.categoryPlaceholder}
            options={businessCategories}
            value={category}
            onChange={(ev) => setCategory(ev.target.value as BusinessCategoryId)}
            error={flow.errors.category}
          />
          <TextField
            label={f.address}
            name="street-address"
            autoComplete="street-address"
            maxLength={limits.addressMax}
            value={address}
            onChange={(ev) => setAddress(ev.target.value)}
            error={flow.errors.address}
          />
          <TextArea
            label={f.description}
            optional
            name="description"
            maxLength={limits.businessDescriptionMax}
            value={description}
            onChange={(ev) => setDescription(ev.target.value)}
          />
          <ImageUpload
            label={f.logo}
            optional
            value={logo}
            onChange={setLogo}
            uploadLabel={f.uploadLogo}
            changeLabel={f.changeLogo}
          />
        </>
      )}
    </StepLayout>
  )
}
