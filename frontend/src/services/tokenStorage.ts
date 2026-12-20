const KEY = 'nowmates.token'

/** Stores the JWT from login. localStorage can throw (private mode, blocked storage), so every call is guarded. */
export const tokenStorage = {
  get(): string | null {
    try {
      return localStorage.getItem(KEY)
    } catch {
      return null
    }
  },
  set(token: string): void {
    try {
      localStorage.setItem(KEY, token)
    } catch {
      // Without storage the user stays logged in until the tab reloads
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(KEY)
    } catch {
      // nothing to clear
    }
  },
}
