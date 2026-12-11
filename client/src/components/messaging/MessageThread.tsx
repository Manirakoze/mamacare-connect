import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef } from 'react'
import { ApiError } from '../../api/api-client'
import { deleteMessage, editMessage, getMessages, markMessageRead, sendMessage } from '../../api/message-api'
import { useAuth } from '../../hooks/useAuth'
import { MessageBubble } from './MessageBubble'
import { MessageComposer } from './MessageComposer'

export function MessageThread({ bookingId }: { bookingId: string }) {
  const { user } = useAuth()
  const client = useQueryClient()
  const markedRead = useRef(new Set<string>())
  const query = useInfiniteQuery({
    queryKey: ['messages', bookingId],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => getMessages(bookingId, pageParam),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: Boolean(user),
  })
  const messages = useMemo(() => query.data?.pages.flatMap((page) => page.messages)
    .slice().sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()) ?? [], [query.data])
  const send = useMutation({ mutationFn: (content: string) => sendMessage(bookingId, content), onSuccess: () => void client.invalidateQueries({ queryKey: ['messages', bookingId] }) })
  const edit = useMutation({ mutationFn: ({ id, content }: { id: string; content: string }) => editMessage(id, content), onSuccess: () => void client.invalidateQueries({ queryKey: ['messages', bookingId] }) })
  const remove = useMutation({ mutationFn: (id: string) => deleteMessage(id), onSuccess: () => void client.invalidateQueries({ queryKey: ['messages', bookingId] }) })
  const read = useMutation({ mutationFn: (id: string) => markMessageRead(id), onSuccess: () => void client.invalidateQueries({ queryKey: ['notification-unread'] }) })

  useEffect(() => {
    for (const message of messages) {
      if (message.receiverId === user?.id && !message.readAt && !markedRead.current.has(message.id)) {
        markedRead.current.add(message.id)
        read.mutate(message.id, { onError: () => markedRead.current.delete(message.id) })
      }
    }
  }, [messages, read, user?.id])

  const error = send.error ?? edit.error ?? remove.error ?? query.error
  return <section className="message-thread" aria-label="Booking messages">
    <div className="button-row"><h3>Messages</h3><span className="muted">Newest messages appear at the bottom</span></div>
    {query.isPending ? <p role="status">Loading messages…</p> : null}
    {query.isError ? <MessageError error={query.error} retry={() => void query.refetch()} /> : null}
    {query.hasNextPage ? <button className="button button--secondary" type="button" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>{query.isFetchingNextPage ? 'Loading…' : 'Load older messages'}</button> : null}
    <div className="message-list" aria-live="polite" aria-busy={send.isPending}>{messages.map((message) => <MessageBubble key={message.id} message={message} mine={message.senderId === user?.id} busy={edit.isPending || remove.isPending} onEdit={(id, content) => edit.mutateAsync({ id, content }).then(() => undefined)} onDelete={(id) => remove.mutateAsync(id).then(() => undefined)} />)}{messages.length === 0 && !query.isPending ? <p className="muted">No messages yet. Start a private conversation about this booking.</p> : null}</div>
    {!query.isError ? <MessageComposer disabled={send.isPending} onSubmit={(content) => send.mutateAsync(content).then(() => undefined)} /> : null}
    {error && error !== query.error ? <MessageError error={error} /> : null}
  </section>
}

function MessageError({ error, retry }: { error: unknown; retry?: () => void }) {
  let message = error instanceof Error ? error.message : 'Unable to complete the message request.'
  if (error instanceof ApiError) {
    if (error.status === 401) message = 'Your session expired. Sign in again to view these messages.'
    else if (error.status === 403) message = 'You are not allowed to access this booking conversation.'
    else if (error.status === 404) message = 'This booking or message could not be found.'
    else if (error.status === 429) message = 'Too many message requests. Please wait before trying again.'
  }
  return <div className="message-error" role="alert"><p>{message}</p>{retry ? <button type="button" className="button button--secondary" onClick={retry}>Retry</button> : null}</div>
}
