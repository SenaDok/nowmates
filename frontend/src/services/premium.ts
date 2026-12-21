/* The API has no premium flag yet (see docs/FRONTEND_TODO_BACKEND.md), so it stays in this browser. */

const keyFor = (userId: string) => `nowmates.premium.${userId}`

export function isPremium(userId: string): boolean {
  try {
    return localStorage.getItem(keyFor(userId)) === 'true'
  } catch {
    return false
  }
}

/** No real payment: only switches the account to Premium. Throws if the browser refuses to store it. */
export function subscribePremium(userId: string): void {
  localStorage.setItem(keyFor(userId), 'true')
}

/** Switches Premium off again (browser only). */
export function unsubscribePremium(userId: string): void {
  localStorage.removeItem(keyFor(userId))
}
