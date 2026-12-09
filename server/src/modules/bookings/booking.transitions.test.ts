import type { BookingStatus, UserRole } from '@prisma/client'
import { describe, expect, it } from 'vitest'
import { getNextBookingStatus, type BookingAction } from './booking.transitions.js'
import { resolveBookingTransition } from './booking-transition.service.js'

const now = new Date('2030-06-01T10:00:00.000Z')
const future = new Date('2030-06-03T10:00:00.000Z')
const started = new Date('2030-06-01T09:00:00.000Z')
const statuses: BookingStatus[] = ['PENDING', 'ACCEPTED', 'DECLINED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'DISPUTED']
const actions: BookingAction[] = ['ACCEPT', 'DECLINE', 'START', 'COMPLETE', 'CANCEL']

const validTransitions = new Map<string, BookingStatus>([
  ['HELPER:PENDING:ACCEPT', 'ACCEPTED'],
  ['HELPER:PENDING:DECLINE', 'DECLINED'],
  ['FAMILY:PENDING:CANCEL', 'CANCELLED'],
  ['HELPER:ACCEPTED:START', 'IN_PROGRESS'],
  ['FAMILY:ACCEPTED:CANCEL', 'CANCELLED'],
  ['HELPER:IN_PROGRESS:COMPLETE', 'COMPLETED'],
])

function transition(role: UserRole, status: BookingStatus, action: BookingAction) {
  return () =>
    getNextBookingStatus(action, {
      role,
      status,
      startsAt: action === 'START' ? started : future,
      now,
      isFamily: role === 'FAMILY',
      isHelper: role === 'HELPER',
    })
}

describe('booking status transitions', () => {
  for (const role of ['FAMILY', 'HELPER'] as const) {
    for (const status of statuses) {
      for (const action of actions) {
        const expected = validTransitions.get(`${role}:${status}:${action}`)
        if (expected) {
          it(`allows ${role} ${action} from ${status}`, () => {
            expect(transition(role, status, action)()).toBe(expected)
          })
        } else {
          it(`rejects ${role} ${action} from ${status}`, () => {
            expect(transition(role, status, action)).toThrow()
          })
        }
      }
    }
  }

  it('rejects an administrator mutation', () => {
    expect(() =>
      getNextBookingStatus('ACCEPT', { role: 'ADMIN', status: 'PENDING', startsAt: future, now, isFamily: false, isHelper: false }),
    ).toThrow('Administrators cannot mutate booking workflow states.')
  })

  it('rejects non-participant mutations', () => {
    expect(() =>
      getNextBookingStatus('ACCEPT', { role: 'HELPER', status: 'PENDING', startsAt: future, now, isFamily: false, isHelper: false }),
    ).toThrow('not a participant')
  })

  it('rejects starting before scheduled time', () => {
    expect(() =>
      getNextBookingStatus('START', { role: 'HELPER', status: 'ACCEPTED', startsAt: future, now, isFamily: false, isHelper: true }),
    ).toThrow('before its scheduled time')
  })

  it('rejects accepted cancellation within 24 hours', () => {
    expect(() =>
      getNextBookingStatus('CANCEL', {
        role: 'FAMILY', status: 'ACCEPTED', startsAt: new Date(now.getTime() + 23 * 60 * 60 * 1000), now,
        isFamily: true, isHelper: false,
      }),
    ).toThrow('24 hours')
  })

  it('rejects decline without a reason', () => {
    expect(() =>
      resolveBookingTransition('DECLINE', {
        role: 'HELPER', status: 'PENDING', startsAt: future,
        actorId: 'helper-1', familyId: 'family-1', helperId: 'helper-1', now,
      }),
    ).toThrow('decline reason')
  })
})
