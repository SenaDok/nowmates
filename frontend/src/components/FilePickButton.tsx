import { useRef, useState } from 'react'
import { limits } from '../config/limits'
import { copy } from '../config/copy'
import { ImageError, prepareImage } from '../lib/image'
import { Button } from './Button'

interface FilePickButtonProps {
  label: string
  onPicked: (dataUrl: string) => void
  onError: (message: string | null) => void
}

/** A button that opens the file picker for an image and returns it shrunk, as a data URL. */
export function FilePickButton({ label, onPicked, onError }: FilePickButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const handleChange = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    onError(null)
    try {
      onPicked(await prepareImage(file))
    } catch (err) {
      onError(err instanceof ImageError ? err.message : copy.signup.errors.imageRead)
    } finally {
      setBusy(false)
      // Allow picking the same file again after removing it
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={limits.imageTypes.join(',')}
        className="visually-hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => void handleChange(e.target.files?.[0])}
      />
      <Button variant="secondary" size="small" loading={busy} onClick={() => inputRef.current?.click()}>
        {label}
      </Button>
    </>
  )
}
