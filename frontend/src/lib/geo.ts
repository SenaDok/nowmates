import { copy } from '../config/copy'
import { limits } from '../config/limits'

export class LocationError extends Error {}

function round(value: number): number {
  const factor = 10 ** limits.coordDecimals
  return Math.round(value * factor) / factor
}

/** Asks the browser for the position and returns only rounded coordinates. */
export function getRoundedPosition(): Promise<{ lat: number; lng: number }> {
  const errors = copy.signup.errors
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new LocationError(errors.locationUnavailable))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: round(pos.coords.latitude), lng: round(pos.coords.longitude) }),
      (err) =>
        reject(
          new LocationError(err.code === err.PERMISSION_DENIED ? errors.locationDenied : errors.locationUnavailable),
        ),
      // A rough position is all we keep, so don't ask for GPS precision
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 10 * 60_000 },
    )
  })
}
