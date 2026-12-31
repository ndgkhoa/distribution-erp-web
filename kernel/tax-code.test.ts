import { describe, expect, it } from 'vitest'

import { isTaxCode } from '#kernel/tax-code.ts'

describe('isTaxCode', () => {
  it.each([
    { kind: 'company', code: '0100233488' },
    { kind: 'branch', code: '0314409058-002' },
    { kind: 'individual', code: '099000000001' },
  ] as const)('accepts $code for a $kind', ({ kind, code }) => {
    expect(isTaxCode(kind, code)).toBe(true)
  })

  it.each([
    { kind: 'company', code: '0100233480' },
    { kind: 'company', code: '0100233488-001' },
    { kind: 'company', code: '010023348' },
    { kind: 'branch', code: '0314409058' },
    { kind: 'branch', code: '0314409058002' },
    { kind: 'branch', code: '0314409058-000' },
    { kind: 'branch', code: '0314409051-002' },
    { kind: 'individual', code: '0100233488' },
  ] as const)('refuses $code for a $kind', ({ kind, code }) => {
    expect(isTaxCode(kind, code)).toBe(false)
  })
})
