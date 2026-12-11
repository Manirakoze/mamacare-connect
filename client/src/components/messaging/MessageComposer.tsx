import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { messageSchema, type MessageInput } from '../../schemas/message-schema'

export function MessageComposer({ disabled, onSubmit }: { disabled: boolean; onSubmit: (value: string) => Promise<void> }) {
  const form = useForm<MessageInput>({ resolver: zodResolver(messageSchema), defaultValues: { content: '' } })
  const content = form.watch('content')
  const submit = form.handleSubmit(async ({ content: rawContent }) => {
    await onSubmit(rawContent.trim())
    form.reset()
  })
  return <form className="message-composer" onSubmit={submit}>
    <label className="sr-only" htmlFor="message-content">Message</label>
    <textarea id="message-content" rows={3} maxLength={2_000} aria-describedby="message-count" placeholder="Write a message…" {...form.register('content')} />
    <div className="message-composer__meta"><span id="message-count">{content.length}/2,000</span><button className="button button--primary" disabled={disabled || form.formState.isSubmitting || !content.trim()} type="submit">{form.formState.isSubmitting ? 'Sending…' : 'Send'}</button></div>
    {form.formState.errors.content ? <p className="form-error">{form.formState.errors.content.message}</p> : null}
  </form>
}
