/** Whole minutes from `now` until `iso`, never below 0. */
export function minutesUntil(iso: string, now: number): number {
  return Math.max(0, Math.floor((new Date(iso).getTime() - now) / 60_000))
}
