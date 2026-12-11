import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { replyToReview } from '../../api/review-api'
import { reviewReplySchema } from '../../schemas/review-schema'

export function ReviewReplyForm({ reviewId, helperProfileId }: { reviewId: string; helperProfileId: string }) {
  const client = useQueryClient()
  const form = useForm<{ reply: string }>({ resolver: zodResolver(reviewReplySchema) })
  const mutation = useMutation({
    mutationFn: (reply: string) => replyToReview(reviewId, reply),
    onSuccess: () => { form.reset(); void client.invalidateQueries({ queryKey: ['helper-reviews', helperProfileId] }) },
  })
  return <form className="trust-form review-reply-form" onSubmit={form.handleSubmit(({ reply }) => mutation.mutate(reply))}><label htmlFor={`reply-${reviewId}`}>Reply to this review<textarea id={`reply-${reviewId}`} rows={3} maxLength={1_000} {...form.register('reply')} /></label><div className="button-row"><span className="muted">Maximum 1,000 characters</span><button className="button button--secondary" disabled={mutation.isPending} type="submit">{mutation.isPending ? 'Sending…' : 'Post reply'}</button></div>{form.formState.errors.reply ? <p className="form-error">{form.formState.errors.reply.message}</p> : null}{mutation.isError ? <p className="form-error" role="alert">{mutation.error instanceof Error ? mutation.error.message : 'Unable to post reply.'}</p> : null}</form>
}
