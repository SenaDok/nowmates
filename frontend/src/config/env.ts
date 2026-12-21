/** Base URL of the NowMates API, without a trailing slash. */
export const API_URL: string = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '')
