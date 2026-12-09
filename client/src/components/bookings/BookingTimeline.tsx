import type { BookingHistoryEntry } from '../../types/booking'

export function BookingTimeline({ history }: { history: BookingHistoryEntry[] }) {
  if (history.length === 0) return <p className="form-note">No status history available.</p>
  return <ol className="booking-timeline">{history.map((entry) => <li key={entry.id}><strong>{entry.toStatus.replaceAll('_', ' ')}</strong><time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString()}</time>{entry.reason ? <p>{entry.reason}</p> : null}</li>)}</ol>
}
