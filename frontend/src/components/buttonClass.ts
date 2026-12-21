export type ButtonVariant = 'primary' | 'secondary' | 'ghost'

export interface ButtonStyleOptions {
  variant?: ButtonVariant
  size?: 'normal' | 'small'
  fullWidth?: boolean
}

/** Shared by <Button> and links that should look like buttons. */
export function buttonClass({ variant = 'primary', size = 'normal', fullWidth = false }: ButtonStyleOptions = {}): string {
  return ['btn', `btn--${variant}`, size === 'small' && 'btn--small', fullWidth && 'btn--full'].filter(Boolean).join(' ')
}
