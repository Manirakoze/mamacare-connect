import type { DisputeStatus } from '@prisma/client'
import { describe, expect, it } from 'vitest'
import { canTransitionDispute } from './dispute.transitions.js'

const statuses: DisputeStatus[] = [
  'OPEN',
  'UNDER_REVIEW',
  'AWAITING_FAMILY',
  'AWAITING_HELPER',
  'RESOLVED',
  'CLOSED',
]

const allowed: Readonly<Record<DisputeStatus, readonly DisputeStatus[]>> = {
  OPEN: ['UNDER_REVIEW', 'AWAITING_FAMILY', 'AWAITING_HELPER'],
  UNDER_REVIEW: ['AWAITING_FAMILY', 'AWAITING_HELPER', 'RESOLVED'],
  AWAITING_FAMILY: ['UNDER_REVIEW', 'AWAITING_HELPER', 'RESOLVED'],
  AWAITING_HELPER: ['UNDER_REVIEW', 'AWAITING_FAMILY', 'RESOLVED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
}

describe('dispute status transitions', () => {
  for (const from of statuses) {
    for (const to of statuses) {
      it(`${from} -> ${to}`, () => {
        expect(canTransitionDispute(from, to)).toBe(allowed[from].includes(to))
      })
    }
  }
})
