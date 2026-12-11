export function UnreadBadge({ count }: { count: number }) {
  if (count < 1) return null
  return <span className="unread-badge" aria-label={`${count} unread messages`}>{count}</span>
}
