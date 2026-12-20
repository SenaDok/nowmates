import { useState } from 'react'
import { avatarById, avatars, defaultAvatarFor } from '../config/avatars'
import { copy } from '../config/copy'
import type { Picture } from '../services/localProfile'
import { Avatar } from './Avatar'
import { Button } from './Button'
import { FieldLabel } from './FieldLabel'
import { FilePickButton } from './FilePickButton'

interface AvatarPickerProps {
  /** null = skipped; the preview then shows the avatar the person will get from their name */
  value: Picture | null
  onChange: (value: Picture | null) => void
  name: string
}

export function AvatarPicker({ value, onChange, name }: AvatarPickerProps) {
  const f = copy.signup.fields
  const [error, setError] = useState<string | null>(null)
  const selectedAvatar = value?.kind === 'avatar' ? avatarById(value.avatarId) : undefined

  return (
    <fieldset className="field fieldset">
      <legend className="field__label">
        <FieldLabel text={f.picture} optional />
      </legend>

      <div className="image-upload">
        {value?.kind === 'photo' ? (
          <img src={value.dataUrl} alt="" className="image-upload__preview image-upload__preview--round" />
        ) : (
          <span className="image-upload__preview image-upload__preview--round">
            <Avatar spec={selectedAvatar ?? defaultAvatarFor(name)} size={72} />
          </span>
        )}
        <div className="image-upload__actions">
          <FilePickButton
            label={value?.kind === 'photo' ? f.changePhoto : f.uploadPhoto}
            onPicked={(dataUrl) => onChange({ kind: 'photo', dataUrl })}
            onError={setError}
          />
          {value && (
            <Button variant="ghost" size="small" onClick={() => onChange(null)}>
              {f.removePhoto}
            </Button>
          )}
        </div>
      </div>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}

      <p className="field__hint">{f.orPickAvatar}</p>
      <div className="avatar-grid">
        {avatars.map((spec, i) => (
          <label key={spec.id} className="avatar-grid__item">
            <input
              type="radio"
              name="avatar"
              className="visually-hidden"
              checked={selectedAvatar?.id === spec.id}
              onChange={() => onChange({ kind: 'avatar', avatarId: spec.id })}
            />
            <Avatar spec={spec} size={52} label={f.avatarLabel(i + 1)} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
