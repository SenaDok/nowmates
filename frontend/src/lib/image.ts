import { copy } from '../config/copy'
import { limits } from '../config/limits'

export class ImageError extends Error {}

/**
 * Checks a picked image and shrinks it to limits.imageSize pixels (longest side).
 * Returns a data URL small enough for browser storage.
 */
export async function prepareImage(file: File): Promise<string> {
  const errors = copy.signup.errors
  if (!(limits.imageTypes as readonly string[]).includes(file.type)) throw new ImageError(errors.imageType)
  if (file.size > limits.imageMaxBytes) throw new ImageError(errors.imageSize(limits.imageMaxBytes / 1024 / 1024))

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new ImageError(errors.imageRead)
  }

  const scale = Math.min(1, limits.imageSize / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ImageError(errors.imageRead)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  // PNG keeps transparent logos transparent; photos become JPEG to stay small
  return file.type === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.85)
}
