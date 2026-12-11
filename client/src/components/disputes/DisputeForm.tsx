import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { disputeSchema, type DisputeInput } from '../../schemas/dispute-schema'
export function DisputeForm({ onSubmit, disabled = false }: { onSubmit: (input: DisputeInput) => Promise<void>; disabled?: boolean }) {
  const form = useForm<DisputeInput>({ resolver: zodResolver(disputeSchema) })
  return <form className="trust-form" onSubmit={form.handleSubmit(onSubmit)}><label>Reason for opening a dispute<textarea rows={7} minLength={20} maxLength={3_000} {...form.register('reason')} /></label>{form.formState.errors.reason ? <p className="form-error">{form.formState.errors.reason.message}</p> : null}<p className="form-note">Formal outcomes are determined by an administrator. Payment refunds are not processed here.</p><button className="button button--primary" disabled={disabled || form.formState.isSubmitting}>Open dispute</button></form>
}
