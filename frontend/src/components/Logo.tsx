/** NowMates mark: two friends side by side. Same drawing as public/favicon.svg. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="#6c3fe8" />
      <circle cx="12" cy="13" r="4" fill="#fff" />
      <circle cx="20" cy="13" r="4" fill="#fff" fillOpacity=".75" />
      <path
        d="M6 25c0-3.3 2.7-6 6-6s6 2.7 6 6M14 25c0-3.3 2.7-6 6-6s6 2.7 6 6"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}
