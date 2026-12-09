import { useState } from 'react'
import type { Booking } from '../../types/booking'
import type { UserRole } from '../../types/auth'
import { CancelBookingDialog } from './CancelBookingDialog'

interface Props { booking: Booking; role: UserRole; busy: boolean; onAction(action: 'accept' | 'decline' | 'start' | 'complete' | 'cancel', reason?: string): void }
export function BookingActionPanel({ booking, role, busy, onAction }: Props) {
  const [cancelOpen, setCancelOpen] = useState(false)
  const [declineReason, setDeclineReason] = useState('')
  const cancellable = ['PENDING', 'ACCEPTED'].includes(booking.status)
  return <section className="helper-panel booking-action-panel"><h3>Booking actions</h3>{role === 'HELPER' && booking.status === 'PENDING' ? <><button className="button button--primary" disabled={busy} onClick={() => onAction('accept')}>Accept request</button><label className="form-field">Decline reason<textarea minLength={3} value={declineReason} onChange={(event) => setDeclineReason(event.target.value)} /></label><button className="button button--secondary danger" disabled={busy || declineReason.trim().length < 3} onClick={() => onAction('decline', declineReason)}>Decline request</button></> : null}{role === 'HELPER' && booking.status === 'ACCEPTED' ? <button className="button button--primary" disabled={busy} onClick={() => { if (window.confirm('Start this service now?')) onAction('start') }}>Start service</button> : null}{role === 'HELPER' && booking.status === 'IN_PROGRESS' ? <><p className="form-note">Complete only after the service has finished.</p><button className="button button--primary" disabled={busy} onClick={() => { if (window.confirm('Mark this service as completed? This cannot be repeated.')) onAction('complete') }}>{busy ? 'Completing…' : 'Complete service'}</button></> : null}{cancellable ? <button className="button button--secondary danger" disabled={busy} onClick={() => setCancelOpen(true)}>Cancel booking</button> : null}<CancelBookingDialog open={cancelOpen} busy={busy} onClose={() => setCancelOpen(false)} onConfirm={(reason) => onAction('cancel', reason)} /></section>
}
