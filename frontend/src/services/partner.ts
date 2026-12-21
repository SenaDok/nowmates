/* The API has no Partner flag yet (see docs/FRONTEND_TODO_BACKEND.md), so it stays in this browser. */

const keyFor = (userId: string) => `nowmates.partner.${userId}`

export function isPartner(userId: string): boolean {
  try {
    return localStorage.getItem(keyFor(userId)) === 'true'
  } catch {
    return false
  }
}

/** No real payment: only switches the account to Partner. Throws if the browser refuses to store it. */
export function subscribePartner(userId: string): void {
  localStorage.setItem(keyFor(userId), 'true')
}

/** Switches back to the Free listing (browser only). */
export function unsubscribePartner(userId: string): void {
  localStorage.removeItem(keyFor(userId))
}
