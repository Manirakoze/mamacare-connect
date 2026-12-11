import type { IncidentStatus } from '@prisma/client'
import { describe, expect, it } from 'vitest'
import { canTransitionIncident } from './incident.transitions.js'

const statuses: IncidentStatus[] = [
  'OPEN',
  'UNDER_REVIEW',
  'NEEDS_INFORMATION',
  'RESOLVED',
  'CLOSED',
]

const allowed: Readonly<Record<IncidentStatus, readonly IncidentStatus[]>> = {
  OPEN: ['UNDER_REVIEW', 'NEEDS_INFORMATION', 'RESOLVED', 'CLOSED'],
  UNDER_REVIEW: ['NEEDS_INFORMATION', 'RESOLVED', 'CLOSED'],
  NEEDS_INFORMATION: ['UNDER_REVIEW', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
}

describe('incident status transitions', () => {
  for (const from of statuses) {
    for (const to of statuses) {
      it(`${from} -> ${to}`, () => {
        expect(canTransitionIncident(from, to)).toBe(allowed[from].includes(to))
      })
    }
  }
})
