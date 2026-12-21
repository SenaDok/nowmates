const GRADIENTS = [
  'linear-gradient(135deg, #6c3fe8, #9b3fe8)',
  'linear-gradient(135deg, #18a86b, #34d399)',
  'linear-gradient(135deg, #d97706, #fbbf24)',
  'linear-gradient(135deg, #e03f3f, #f08a8a)',
]
const TONES = ['accent', 'green', 'amber', 'red'] as const

function hash(text: string): number {
  let h = 0
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h
}

export const gradientFor = (key: string) => GRADIENTS[hash(key) % GRADIENTS.length]
export const toneFor = (key: string) => TONES[hash(key) % TONES.length]

/** "Lena Schmidt" becomes "Lena" */
export const firstName = (name: string) => name.trim().split(/\s+/)[0]

/** "Lena Schmidt" becomes "LS" */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}
