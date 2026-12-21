/** The 10 illustrated avatars a person can pick. Drawn by components/Avatar.tsx. */
export type HairStyle = 'short' | 'long' | 'bun' | 'curly' | 'none'

export interface AvatarSpec {
  id: string
  background: string
  skin: string
  hair: string
  hairStyle: HairStyle
  shirt: string
}

export const avatars: readonly AvatarSpec[] = [
  { id: 'a1', background: '#e9e2ff', skin: '#f2c9a5', hair: '#3b2a20', hairStyle: 'short', shirt: '#6c3fe8' },
  { id: 'a2', background: '#ffe3d6', skin: '#8d5a3b', hair: '#1f1612', hairStyle: 'curly', shirt: '#e8703f' },
  { id: 'a3', background: '#d9f2e6', skin: '#e8b48f', hair: '#a5562b', hairStyle: 'long', shirt: '#2f9e6e' },
  { id: 'a4', background: '#fff1c7', skin: '#c68b62', hair: '#2b1d14', hairStyle: 'bun', shirt: '#d9a020' },
  { id: 'a5', background: '#dcecff', skin: '#f5d3b8', hair: '#d9a441', hairStyle: 'short', shirt: '#3f7be8' },
  { id: 'a6', background: '#ffdbe7', skin: '#6b4026', hair: '#14100d', hairStyle: 'none', shirt: '#e83f7b' },
  { id: 'a7', background: '#e2f5fb', skin: '#deae84', hair: '#5a3a24', hairStyle: 'long', shirt: '#1fa3c4' },
  { id: 'a8', background: '#efe6da', skin: '#9c6a48', hair: '#2a1b12', hairStyle: 'bun', shirt: '#8a6a4a' },
  { id: 'a9', background: '#e6f7d9', skin: '#f0c4a0', hair: '#8c8c8c', hairStyle: 'curly', shirt: '#5aa83a' },
  { id: 'a10', background: '#f3e0ff', skin: '#b67b55', hair: '#6b2f8a', hairStyle: 'short', shirt: '#9d4fe8' },
]

export function avatarById(id: string): AvatarSpec | undefined {
  return avatars.find((a) => a.id === id)
}

/** The avatar given to someone who skips the picture: always the same one for the same name. */
export function defaultAvatarFor(name: string): AvatarSpec {
  const key = name.trim().toLowerCase()
  let hash = 0
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  return avatars[hash % avatars.length]
}
