import { useQuery } from '@tanstack/react-query'
import { getUnreadCount } from '../../api/notification-api'
import { clientEnv } from '../../lib/env'
import { useAuth } from '../../hooks/useAuth'
import { UnreadBadge } from '../messaging/UnreadBadge'

export function NotificationBadge() {
  const { isAuthenticated } = useAuth()
  const query = useQuery({
    queryKey: ['notification-unread'],
    queryFn: getUnreadCount,
    enabled: isAuthenticated,
    refetchInterval: isAuthenticated ? clientEnv.VITE_NOTIFICATION_POLL_MS : false,
  })
  return <UnreadBadge count={query.data?.unreadCount ?? 0} />
}
