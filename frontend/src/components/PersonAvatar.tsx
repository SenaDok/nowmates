import { avatarById } from '../config/avatars'
import { gradientFor, initials } from '../lib/cardStyle'
import type { Picture } from '../services/localProfile'
import { Avatar } from './Avatar'
import './PersonAvatar.css'

/** A person's photo or illustrated avatar, else their initials. Decorative. */
export function PersonAvatar({ id, name, picture, size }: { id: string; name: string; picture?: Picture; size: number }) {
  const spec = picture?.kind === 'avatar' ? avatarById(picture.avatarId) : undefined
  return (
    <span className="person-avatar" style={{ width: size, height: size, background: gradientFor(id) }} aria-hidden="true">
      {picture?.kind === 'photo' ? <img src={picture.dataUrl} alt="" /> : spec ? <Avatar spec={spec} size={size} /> : initials(name)}
    </span>
  )
}
