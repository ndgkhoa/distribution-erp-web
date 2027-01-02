import { describe, expect, it } from 'vitest'

import { CreditStanding } from '#mock-api/receivables/credit-standing.ts'

const FIGURES = { limit: 100, owed: 50, overdue: 0, undelivered: 30, prepaid: 10 }

describe('CreditStanding', () => {
  it.each([
    { figures: {}, total: 30, excess: 0, problem: undefined },
    { figures: {}, total: 31, excess: 1, problem: 'credit_limit_exceeded' },
    { figures: { limit: null }, total: 1_000_000, excess: 0, problem: undefined },
    { figures: { limit: null, overdue: 1 }, total: 1, excess: 0, problem: 'debts_overdue' },
    { figures: { overdue: 1 }, total: 31, excess: 1, problem: 'debts_overdue' },
    { figures: { limit: 0, owed: 0, undelivered: 0 }, total: 10, excess: 0, problem: undefined },
    {
      figures: { limit: 0, owed: 0, undelivered: 0 },
      total: 11,
      excess: 1,
      problem: 'credit_limit_exceeded',
    },
  ])('gives $problem for $total with $figures', ({ figures, total, excess, problem }) => {
    const standing = new CreditStanding({ ...FIGURES, ...figures })

    expect(standing.excessOf(total)).toBe(excess)
    expect(standing.findProblem(total)).toBe(problem)
  })
})
