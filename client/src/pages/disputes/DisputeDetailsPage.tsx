import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { addDisputeStatement, getDispute } from '../../api/dispute-api'
import { DisputeResolutionPanel } from '../../components/disputes/DisputeResolutionPanel'
import { DisputeTimeline } from '../../components/disputes/DisputeTimeline'
import { disputeStatementSchema } from '../../schemas/dispute-schema'
export function DisputeDetailsPage() {
  const { disputeId = '' } = useParams()
  const client = useQueryClient()
  const { user } = useAuth()
  const query = useQuery({ queryKey: ['dispute', disputeId], queryFn: () => getDispute(disputeId) })
  const form = useForm<{ statement: string }>({ resolver: zodResolver(disputeStatementSchema) })
  const mutation = useMutation({ mutationFn: (statement: string) => addDisputeStatement(disputeId, statement), onSuccess: () => { form.reset(); void client.invalidateQueries({ queryKey: ['dispute', disputeId] }) } })
  if (query.isPending) return <p>Loading dispute…</p>
  if (query.isError) return <p className="form-error" role="alert">Unable to load dispute.</p>
  const dispute = query.data.dispute
  const canRespond = dispute.status !== 'RESOLVED' && dispute.status !== 'CLOSED'
  const ownStatement = user?.role === 'FAMILY' ? dispute.familyStatement : dispute.helperStatement
  return <article className="trust-page"><div className="button-row"><div><p className="eyebrow">Booking dispute</p><h2>{dispute.status.replaceAll('_', ' ')}</h2></div></div><div className="trust-split"><section className="trust-card"><h3>Reason</h3><p>{dispute.reason}</p><h3>Your statement</h3>{ownStatement ? <p>{ownStatement}</p> : <p className="muted">You have not submitted a statement.</p>}{canRespond ? <form className="trust-form" onSubmit={form.handleSubmit(({ statement }) => mutation.mutate(statement))}><label>Update your {user?.role === 'FAMILY' ? 'family' : 'helper'} statement<textarea rows={6} maxLength={5_000} defaultValue={ownStatement ?? ''} {...form.register('statement')} /></label><p className="form-note">You can only update the statement associated with your participant role.</p><button className="button button--primary" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : 'Save statement'}</button></form> : null}<h3>Other participant statement</h3><p>{user?.role === 'FAMILY' ? dispute.helperStatement ?? 'No helper statement yet.' : dispute.familyStatement ?? 'No family statement yet.'}</p><h3>Status timeline</h3><DisputeTimeline history={dispute.history} /></section><DisputeResolutionPanel dispute={dispute} /></div>{mutation.isError ? <p className="form-error" role="alert">The statement could not be saved.</p> : null}</article>
}
