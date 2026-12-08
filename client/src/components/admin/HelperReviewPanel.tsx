import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { approveHelper, rejectHelper, suspendHelper } from '../../api/admin-helper-api'
import type { HelperProfile } from '../../types/helper'

export function HelperReviewPanel({ helper }: { helper: HelperProfile }) {
  const [reason, setReason] = useState('')
  const client = useQueryClient()
  const mutation = useMutation({
    mutationFn: async (action: 'approve' | 'reject' | 'suspend') => action === 'approve' ? approveHelper(helper.id) : action === 'reject' ? rejectHelper(helper.id, reason) : suspendHelper(helper.id, reason),
    onSuccess: () => client.invalidateQueries({ queryKey: ['admin-helper'] }),
  })
  return <section className="helper-panel"><h3>Review decision</h3><label className="form-field">Reason for rejection or suspension<textarea minLength={10} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label>{mutation.isError ? <p role="alert" className="form-error">{mutation.error instanceof Error ? mutation.error.message : 'Review action failed.'}</p> : null}<div className="button-row"><button className="button button--primary" disabled={mutation.isPending} onClick={() => mutation.mutate('approve')}>Approve</button><button className="button button--secondary" disabled={mutation.isPending || reason.trim().length < 10} onClick={() => mutation.mutate('reject')}>Reject</button><button className="button button--secondary danger" disabled={mutation.isPending || reason.trim().length < 10} onClick={() => mutation.mutate('suspend')}>Suspend user</button></div></section>
}
