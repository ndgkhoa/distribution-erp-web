import { describe, expect, it } from 'vitest'

import { toLocalDate } from '#kernel/local-date.ts'

describe('toLocalDate', () => {
  it.each([
    { moment: '2026-12-31T16:59:59Z', expected: '2026-12-31' },
    { moment: '2026-12-31T17:00:00Z', expected: '2027-01-01' },
  ])('puts $moment on $expected in Vietnam', ({ moment, expected }) => {
    expect(toLocalDate(new Date(moment))).toBe(expected)
  })
})
