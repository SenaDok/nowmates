import { useAuth } from '../../state/authContext'
import { businessCategories } from '../../config/businessCategories'
import { getLocalProfile } from '../../services/localProfile'

/** The signed-in business: its name (own edit or sign-up name), category, address and description. */
export function useBusiness() {
  const { user } = useAuth()
  const profile = user ? getLocalProfile(user.id) : null
  if (!user || profile?.accountType !== 'business') return null
  return {
    user,
    name: profile.name || user.displayName,
    categoryId: profile.category,
    category: businessCategories.find((c) => c.id === profile.category)?.label ?? '',
    address: profile.address,
    description: profile.description ?? '',
  }
}
