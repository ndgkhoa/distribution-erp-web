import { describe, expect, it } from 'vitest'

import { Money } from '#kernel/money.ts'

describe('Money', () => {
  it('rounds half a dong up when multiplied', () => {
    expect(Money.vnd(15).times('0.1').amount).toBe(2)
  })

  it('refuses an amount that is not whole dong', () => {
    expect(() => Money.vnd(10.5)).toThrow('invalid_amount')
  })

  it('adds without changing its operands', () => {
    const price = Money.vnd(100_000)

    const total = price.plus(Money.vnd(8_000))

    expect(total.amount).toBe(108_000)
    expect(price.amount).toBe(100_000)
  })
})
