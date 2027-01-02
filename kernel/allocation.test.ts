import { describe, expect, it } from 'vitest'

import { spreadOver } from '#kernel/allocation.ts'

describe('spreadOver', () => {
  it.each([
    { amount: 150, open: [100, 80], parts: [100, 50] },
    { amount: 500, open: [100, 80], parts: [100, 80] },
    { amount: 0, open: [100], parts: [0] },
    { amount: 50, open: [], parts: [] },
  ])('pays $open with $amount from the first to the last', ({ amount, open, parts }) => {
    expect(spreadOver(amount, open)).toEqual(parts)
  })
})
