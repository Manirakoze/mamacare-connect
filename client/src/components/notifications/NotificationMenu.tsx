import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteNotification, getNotifications, markAllNotificationsRead, markNotificationRead } from '../../api/notification-api'
import { useAuth } from '../../hooks/useAuth'
import { NotificationBadge } from './NotificationBadge'
import { NotificationItem } from './NotificationItem'

export function NotificationMenu() {
  const { isAuthenticated } = useAuth()
  const client = useQueryClient()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const query = useQuery({ queryKey: ['notifications', 'menu'], queryFn: () => getNotifications(false, undefined, 5), enabled: isAuthenticated && open })
  const invalidate = () => { void client.invalidateQueries({ queryKey: ['notifications'] }); void client.invalidateQueries({ queryKey: ['notification-unread'] }) }
  const read = useMutation({ mutationFn: markNotificationRead, onSuccess: invalidate })
  const remove = useMutation({ mutationFn: deleteNotification, onSuccess: invalidate })
  const all = useMutation({ mutationFn: markAllNotificationsRead, onSuccess: invalidate })

  useEffect(() => {
    function close(event: MouseEvent) { if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false) }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape' && open) { setOpen(false); trigger.current?.focus() } }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', escape) }
  }, [open])

  return <div className="notification-menu" ref={root}><button ref={trigger} className="notification-bell" type="button" aria-label="Open notifications" aria-expanded={open} aria-controls="notification-dropdown" onClick={() => setOpen((value) => !value)}><span aria-hidden="true">🔔</span><NotificationBadge /></button>{open ? <div className="notification-menu__panel" id="notification-dropdown" role="region" aria-label="Recent notifications"><div className="button-row"><strong>Recent activity</strong><button className="text-button" disabled={all.isPending} onClick={() => all.mutate()} type="button">{all.isPending ? 'Updating…' : 'Mark all read'}</button></div>{query.isPending ? <p role="status">Loading notifications…</p> : null}{query.isError ? <p className="form-error" role="alert">{query.error instanceof Error ? query.error.message : 'Unable to load notifications.'}</p> : null}{!query.isPending && !query.isError && query.data.notifications.length === 0 ? <div className="empty-state"><p>No notifications yet.</p></div> : null}{query.data?.notifications.map((item) => <NotificationItem key={item.id} notification={item} onRead={(id) => read.mutate(id)} onDelete={(id) => remove.mutate(id)} />)}<Link to="/notifications" className="text-link" onClick={() => setOpen(false)}>View all notifications</Link></div> : null}</div>
}
