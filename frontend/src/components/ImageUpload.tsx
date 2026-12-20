import { useId, useState } from 'react'
import { copy } from '../config/copy'
import { Button } from './Button'
import { FieldLabel } from './FieldLabel'
import { FilePickButton } from './FilePickButton'

interface ImageUploadProps {
  label: string
  optional?: boolean
  value: string | null
  onChange: (dataUrl: string | null) => void
  uploadLabel: string
  changeLabel: string
}

/** Single image upload with a preview, e.g. a business logo. */
export function ImageUpload({ label, optional, value, onChange, uploadLabel, changeLabel }: ImageUploadProps) {
  const id = useId()
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="field" role="group" aria-labelledby={id}>
      <span id={id} className="field__label">
        <FieldLabel text={label} optional={optional} />
      </span>
      <div className="image-upload">
        {value && <img src={value} alt="" className="image-upload__preview" />}
        <div className="image-upload__actions">
          <FilePickButton label={value ? changeLabel : uploadLabel} onPicked={onChange} onError={setError} />
          {value && (
            <Button variant="ghost" size="small" onClick={() => onChange(null)}>
              {copy.signup.fields.removePhoto}
            </Button>
          )}
        </div>
      </div>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
