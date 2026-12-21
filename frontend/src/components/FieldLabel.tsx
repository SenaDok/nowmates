import { copy } from '../config/copy'

/** Label text with the grey "(optional)" suffix when the field is optional. */
export function FieldLabel({ text, optional }: { text: string; optional?: boolean }) {
  return (
    <>
      {text}
      {optional && <span className="field__optional"> {copy.optional}</span>}
    </>
  )
}
