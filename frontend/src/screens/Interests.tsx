import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../components/Button'
import { InterestPicker } from '../components/InterestPicker'
import { copy } from '../config/copy'
import { limits } from '../config/limits'
import { errorMessage } from '../lib/errorMessage'
import { setMyInterests } from '../services/interests'
import { useAuth } from '../state/authContext'

/** Edit interests: the same picker as sign-up. */
export function Interests() {
  const t = copy.interestsPage
  const { user, refresh } = useAuth()
  const navigate = useNavigate()
  const [ids, setIds] = useState<string[]>(() => user?.interests.map((i) => i.id) ?? [])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const tooFew = ids.length < limits.minInterests

  const save = async () => {
    setError(null)
    setSaving(true)
    try {
      await setMyInterests(ids)
      await refresh()
      navigate('/profile')
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <div className="stack">
      <div className="settings__top">
        <Link to="/profile" className="icon-btn" aria-label={copy.settings.back}>
          ←
        </Link>
        <h1>{t.title}</h1>
      </div>
      <InterestPicker value={ids} onChange={setIds} error={tooFew ? t.needMore(limits.minInterests) : undefined} />
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
      <Button fullWidth loading={saving} disabled={tooFew} onClick={save}>
        {t.save}
      </Button>
    </div>
  )
}
