import { Link } from 'react-router-dom'
import type { Notification } from '../../types/notification'
import { safeInternalRoute } from '../../lib/safe-redirect'

export function NotificationItem({ notification, onRead, onDelete }: { notification: Notification; onRead: (id: string) => void; onDelete: (id: string) => void }) {
  const internalRoute = safeInternalRoute(notification.link)
  const select = () => onRead(notification.id)
  return <article className={`notification-item ${notification.readAt ? 'notification-item--read' : 'notification-item--unread'}`}>
    <div><div className="notification-item__title"><strong>{notification.title}</strong><span className="notification-state">{notification.readAt ? 'Read' : 'Unread'}</span></div><p>{notification.message}</p><time dateTime={notification.createdAt}>{new Date(notification.createdAt).toLocaleString()}</time></div>
    <div className="button-row"><button type="button" className="text-button" onClick={select} disabled={Boolean(notification.readAt)}>Mark read</button><button type="button" className="text-button danger" onClick={() => onDelete(notification.id)}>Delete</button>{internalRoute ? <Link className="text-link" to={internalRoute} onClick={select}>Open</Link> : null}</div>
  </article>
}
