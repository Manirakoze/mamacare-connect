import { useState } from 'react'
import type { Message } from '../../types/message'

export function MessageBubble({
  message,
  mine,
  busy = false,
  onEdit,
  onDelete,
}: {
  message: Message
  mine: boolean
  busy?: boolean
  onEdit: (messageId: string, content: string) => Promise<void>
  onDelete: (messageId: string) => Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [content, setContent] = useState(message.content)
  const deleted = Boolean(message.deletedAt)

  return <article className={`message-bubble ${mine ? 'message-bubble--mine' : ''}`}>
    {editing && !deleted ? <form className="message-edit-form" onSubmit={async (event) => { event.preventDefault(); const trimmed = content.trim(); if (!trimmed) return; await onEdit(message.id, trimmed); setEditing(false) }}><label className="sr-only" htmlFor={`edit-${message.id}`}>Edit message</label><textarea id={`edit-${message.id}`} rows={3} maxLength={2_000} value={content} onChange={(event) => setContent(event.target.value)} /><div className="button-row"><button className="text-button" type="button" onClick={() => { setContent(message.content); setEditing(false) }}>Cancel</button><button className="button button--primary" disabled={busy || !content.trim()} type="submit">Save</button></div></form> : <p>{deleted ? 'This message was deleted.' : message.content}</p>}
    <footer>{new Date(message.createdAt).toLocaleString()}{message.editedAt ? ' · edited' : ''}{mine && message.readAt ? ' · read' : ''}</footer>
    {mine && !deleted && !editing ? <div className="message-bubble__actions"><button className="text-button" type="button" disabled={busy} onClick={() => setEditing(true)}>Edit</button><button className="text-button danger" type="button" disabled={busy} onClick={() => void onDelete(message.id)}>Delete</button></div> : null}
  </article>
}
