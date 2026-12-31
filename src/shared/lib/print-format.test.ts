import { expect, it } from 'vitest'

import { formatPrintNumber, toDayParts } from '@/shared/lib/print-format'

it('writes numbers the Vietnamese way', () => {
  expect(formatPrintNumber(1_234_567.891)).toBe('1.234.567,89')
})

it('dates a voucher by the day in Vietnam', () => {
  expect(toDayParts('2026-12-30T18:00:00Z')).toEqual({ day: '31', month: '12', year: '2026' })
})
