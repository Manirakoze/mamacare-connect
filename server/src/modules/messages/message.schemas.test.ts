import { describe, expect, it } from 'vitest'
import { createMessageSchema } from './message.schemas.js'

describe('message schema', () => {
  it('requires at least one non-whitespace character', () => {
    expect(createMessageSchema.safeParse({ content: '' }).success).toBe(false)
    expect(createMessageSchema.safeParse({ content: '   ' }).success).toBe(false)
  })

  it('accepts messages up to 2,000 characters', () => {
    expect(createMessageSchema.safeParse({ content: 'a' }).success).toBe(true)
    expect(createMessageSchema.safeParse({ content: 'a'.repeat(2000) }).success).toBe(true)
    expect(createMessageSchema.safeParse({ content: 'a'.repeat(2001) }).success).toBe(false)
  })
})
