import type { AvatarSpec } from '../config/avatars'

const CAP = 'M20 27c0-8 5.5-13 12-13s12 5 12 13c-2-4-6-6-12-6s-10 2-12 6z'

/** Draws one of the illustrated avatars from config/avatars.ts. Decorative unless given a label. */
export function Avatar({ spec, size = 64, label }: { spec: AvatarSpec; size?: number; label?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="avatar"
    >
      <rect width="64" height="64" fill={spec.background} />
      {spec.hairStyle === 'long' && <path d="M19 28c0-9 6-14 13-14s13 5 13 14v15h-6V30H25v13h-6z" fill={spec.hair} />}
      <path d="M13 64c0-11 8.5-17 19-17s19 6 19 17z" fill={spec.shirt} />
      <rect x="28" y="38" width="8" height="10" rx="3" fill={spec.skin} />
      <circle cx="32" cy="29" r="12" fill={spec.skin} />
      <circle cx="27.5" cy="29.5" r="1.5" fill="#2b2b2b" />
      <circle cx="36.5" cy="29.5" r="1.5" fill="#2b2b2b" />
      <path d="M28.5 34q3.5 3 7 0" stroke="#2b2b2b" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      {(spec.hairStyle === 'short' || spec.hairStyle === 'long' || spec.hairStyle === 'bun') && (
        <path d={CAP} fill={spec.hair} />
      )}
      {spec.hairStyle === 'bun' && <circle cx="32" cy="13" r="5" fill={spec.hair} />}
      {spec.hairStyle === 'curly' &&
        [
          [21, 24],
          [25, 18.5],
          [32, 16],
          [39, 18.5],
          [43, 24],
        ].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="5" fill={spec.hair} />)}
    </svg>
  )
}
