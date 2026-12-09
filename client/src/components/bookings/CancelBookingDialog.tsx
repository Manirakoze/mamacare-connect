import { useState } from 'react'

interface Props { open: boolean; busy: boolean; onClose(): void; onConfirm(reason: string): void }
export function CancelBookingDialog({ open, busy, onClose, onConfirm }: Props) {
  const [reason, setReason] = useState('')
  if (!open) return null
  return <div className="dialog-backdrop" role="presentation"><section className="dialog" role="dialog" aria-modal="true" aria-labelledby="cancel-title"><h3 id="cancel-title">Cancel booking</h3><p>Please explain the cancellation. Both participants receive the audit reason.</p><label className="form-field">Reason<textarea autoFocus minLength={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} /></label><div className="button-row"><button className="button button--secondary" type="button" disabled={busy} onClick={onClose}>Keep booking</button><button className="button button--danger" type="button" disabled={busy || reason.trim().length < 3} onClick={() => onConfirm(reason.trim())}>{busy ? 'Cancelling…' : 'Cancel booking'}</button></div></section></div>
}
