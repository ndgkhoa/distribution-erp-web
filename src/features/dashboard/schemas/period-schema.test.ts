import { describe, expect, it } from 'vitest'

import { toDateRange, zPeriodName } from '@/features/dashboard/schemas/period-schema'

describe('period of the dashboard', () => {
  it.each([
    { name: 'today', range: { from: '2027-01-04', to: '2027-01-04' } },
    { name: 'week', range: { from: '2026-12-29', to: '2027-01-04' } },
    { name: 'days_30', range: { from: '2026-12-06', to: '2027-01-04' } },
    { name: 'month', range: { from: '2027-01-01', to: '2027-01-04' } },
    { name: 'last_month', range: { from: '2026-12-01', to: '2026-12-31' } },
  ] as const)('$name starts and ends on the right day', ({ name, range }) => {
    expect(toDateRange(name, '2027-01-04')).toEqual(range)
  })

  it('falls back to 30 days for an unknown name in the address', () => {
    expect(zPeriodName.parse('decade')).toBe('days_30')
    expect(zPeriodName.parse(undefined)).toBe('days_30')
  })
})
