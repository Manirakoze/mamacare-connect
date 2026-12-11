import type { DisputeResolution } from '@prisma/client'

export type RefundPlaceholderInput = {
  disputeId: string
  resolution: DisputeResolution
}

export type RefundPlaceholderResult = {
  status: 'DEFERRED'
  provider: 'FUTURE_STRIPE'
}

export async function deferRefundProcessing(
  input: RefundPlaceholderInput,
): Promise<RefundPlaceholderResult> {
  void input
  return { status: 'DEFERRED', provider: 'FUTURE_STRIPE' }
}
