import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { copy } from '../config/copy'
import { limits } from '../config/limits'
import { getUnreadCount } from '../services/notifications'

/** Bell with the unread count, polled from the API. Render it only for signed-in users. */
export function NotificationBell() {
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    let cancelled = false
    const load = () =>
      getUnreadCount()
        .then((n) => !cancelled && setUnread(n))
        // Keep the last known count; the next poll tries again
        .catch(() => {})
    void load()
    const timer = window.setInterval(load, limits.unreadPollMs)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [])

  return (
    <Link to="/notifications" className="bell" aria-label={copy.bell.label(unread)}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
        <path
          d="M12 3a6 6 0 0 0-6 6v3.6L4.3 15.4A1 1 0 0 0 5.2 17h13.6a1 1 0 0 0 .9-1.6L18 12.6V9a6 6 0 0 0-6-6Zm-2.5 15.5a2.5 2.5 0 0 0 5 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {unread > 0 && (
        <span className="bell__badge" aria-hidden="true">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </Link>
  )
}
