import { describe, expect, it } from 'vitest'
import { createAccessToken, verifyAccessToken } from './auth.tokens.js'

describe('access tokens', () => {
  it('contains the user identity and role', () => {
    const token = createAccessToken('user-123', 'HELPER')

    expect(verifyAccessToken(token)).toEqual({ sub: 'user-123', role: 'HELPER' })
  })

  it('rejects a modified token', () => {
    const token = createAccessToken('user-123', 'FAMILY')
    const parts = token.split('.')
    const tamperedToken = `${parts[0]}.${parts[1]}.tampered`

    expect(() => verifyAccessToken(tamperedToken)).toThrow()
  })
})
