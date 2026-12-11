import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { deleteNotification, getNotifications, markAllNotificationsRead, markNotificationRead } from '../api/notification-api'
import { NotificationItem } from '../components/notifications/NotificationItem'
export function NotificationsPage() {
  const client = useQueryClient()
  const [unreadOnly, setUnreadOnly] = useState(false)
  const query = useInfiniteQuery({
    queryKey: ['notifications', unreadOnly],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => getNotifications(unreadOnly, pageParam),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  })
  const notifications = query.data?.pages.flatMap((page) => page.notifications) ?? []
  const refresh = () => { void client.invalidateQueries({ queryKey: ['notifications'] }); void client.invalidateQueries({ queryKey: ['notification-unread'] }) }
  const read = useMutation({ mutationFn: markNotificationRead, onSuccess: refresh })
  const remove = useMutation({ mutationFn: deleteNotification, onSuccess: refresh })
  const all = useMutation({ mutationFn: markAllNotificationsRead, onSuccess: refresh })
  return <section className="trust-page"><header className="button-row"><div><p className="eyebrow">Account activity</p><h2>Notifications</h2></div><div className="button-row"><label className="checkbox-label"><input type="checkbox" checked={unreadOnly} onChange={(event) => setUnreadOnly(event.target.checked)} />Unread only</label><button className="button button--secondary" type="button" onClick={() => all.mutate()} disabled={all.isPending}>{all.isPending ? 'Updating…' : 'Mark all read'}</button></div></header>{query.isPending ? <p role="status">Loading notifications…</p> : null}{query.isError ? <div className="message-error" role="alert"><p>{query.error instanceof Error ? query.error.message : 'Unable to load notifications.'}</p><button className="button button--secondary" type="button" onClick={() => void query.refetch()}>Retry</button></div> : null}<div className="trust-list">{!query.isPending && !query.isError && notifications.length === 0 ? <div className="empty-state"><h3>You’re all caught up</h3><p>{unreadOnly ? 'There are no unread notifications.' : 'No notifications yet.'}</p></div> : null}{notifications.map((item) => <NotificationItem key={item.id} notification={item} onRead={(id) => read.mutate(id)} onDelete={(id) => remove.mutate(id)} />)}</div>{query.hasNextPage ? <div className="pagination"><button className="button button--secondary" type="button" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>{query.isFetchingNextPage ? 'Loading…' : 'Load more notifications'}</button></div> : null}{read.isError || remove.isError || all.isError ? <p className="form-error" role="alert">The notification action could not be completed. Please try again.</p> : null}</section>
}
