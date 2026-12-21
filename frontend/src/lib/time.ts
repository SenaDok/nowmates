import { copy } from '../config/copy'

/** "Just now", "2m ago", "2h ago", "Yesterday". Notifications are at most about a day old. */
export function timeAgo(iso: string, now: number): string {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return copy.timeAgo.now
  if (minutes < 60) return copy.timeAgo.minutes(minutes)
  if (minutes < 24 * 60) return copy.timeAgo.hours(Math.floor(minutes / 60))
  return copy.timeAgo.yesterday
}

/** Whole minutes from `now` until `iso`, never below 0. */
export function minutesUntil(iso: string, now: number): number {
  return Math.max(0, Math.floor((new Date(iso).getTime() - now) / 60_000))
}
