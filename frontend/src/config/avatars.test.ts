import { describe, expect, it } from 'vitest'
import { avatars, defaultAvatarFor } from './avatars'

describe('defaultAvatarFor', () => {
  it('gives the same avatar for the same name', () => {
    expect(defaultAvatarFor('Sam Lee')).toBe(defaultAvatarFor('  sam lee '))
  })

  it('always returns one of the 10 avatars, and not the same one for everybody', () => {
    const names = ['Sam', 'Alex', 'Mia', 'Jonas', 'Lea', 'Noah', 'Emma', 'Ben']
    const picked = names.map(defaultAvatarFor)
    picked.forEach((a) => expect(avatars).toContain(a))
    expect(new Set(picked).size).toBeGreaterThan(1)
  })
})
