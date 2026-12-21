import { useState } from 'react'
import { copy } from '../config/copy'
import { limits } from '../config/limits'
import { getRoundedPosition, LocationError } from '../lib/geo'
import type { Area } from '../services/localProfile'
import { Button } from './Button'
import { TextField } from './TextField'

interface AreaFieldProps {
  value: Area
  onChange: (value: Area) => void
  /** Shown when neither a district/city nor a location was given */
  error?: string
}

/** Required approximate area: a typed district/city, or rounded coordinates from the browser. */
export function AreaField({ value, onChange, error }: AreaFieldProps) {
  const f = copy.signup.fields
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)
  const hasCoords = value.lat !== undefined && value.lng !== undefined

  const locate = async () => {
    setLocating(true)
    setLocationError(null)
    try {
      const { lat, lng } = await getRoundedPosition()
      onChange({ lat, lng })
    } catch (err) {
      setLocationError(err instanceof LocationError ? err.message : copy.signup.errors.locationUnavailable)
    } finally {
      setLocating(false)
    }
  }

  return (
    <div className="stack area-field">
      {hasCoords ? (
        <div className="field">
          <span className="field__label">{f.area}</span>
          <div className="area-field__saved">
            <span>{f.locationSaved}</span>
            <Button variant="ghost" size="small" onClick={() => onChange({})}>
              {f.clearLocation}
            </Button>
          </div>
        </div>
      ) : (
        <TextField
          label={f.area}
          required
          placeholder={f.areaPlaceholder}
          autoComplete="address-level2"
          maxLength={limits.areaMax}
          value={value.label ?? ''}
          // Typing replaces any saved coordinates
          onChange={(e) => onChange({ label: e.target.value })}
          error={error}
        />
      )}
      {!hasCoords && (
        <Button variant="secondary" size="small" loading={locating} onClick={locate} className="area-field__locate">
          {locating ? f.locating : f.useLocation}
        </Button>
      )}
      {locationError && (
        <p className="field__error" role="alert">
          {locationError}
        </p>
      )}
      <p className="field__hint">{f.areaWhy}</p>
    </div>
  )
}
