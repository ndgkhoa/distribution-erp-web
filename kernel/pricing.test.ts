import { describe, expect, it } from 'vitest'

import { priceLine, totalOrder } from '#kernel/pricing.ts'

function line(quantity: number, unitPrice: number, vatPercent = 10) {
  return { quantity, unitPrice, discountPercent: 0, vatPercent }
}

describe('priceLine', () => {
  it.each([
    { quantity: 3, unitPrice: 76_800, discountPercent: 0, amount: 230_400 },
    { quantity: 3, unitPrice: 333, discountPercent: 50, amount: 500 },
    { quantity: 1, unitPrice: 1000, discountPercent: 12.5, amount: 875 },
    { quantity: 7, unitPrice: 1999, discountPercent: 100, amount: 0 },
  ])('gives $amount for $quantity at $unitPrice less $discountPercent%', ({ amount, ...priced }) => {
    expect(priceLine(priced).amount).toBe(amount)
  })
})

describe('totalOrder', () => {
  it('rounds VAT once per rate, not per line', () => {
    const { net, vat, total } = totalOrder([line(1, 14), line(1, 14), line(1, 14)])

    expect([net.amount, vat.amount, total.amount]).toEqual([42, 4, 46])
  })

  it('keeps rates apart, the lowest first', () => {
    const { vatByRate, total } = totalOrder([line(2, 1000, 10), line(1, 1000, 5), line(1, 500, 0)])

    expect(vatByRate.map(({ percent, base, vat }) => [percent, base.amount, vat.amount])).toEqual([
      [0, 500, 0],
      [5, 1000, 50],
      [10, 2000, 200],
    ])
    expect(total.amount).toBe(3750)
  })

  it('is zero without lines', () => {
    expect(totalOrder([]).total.amount).toBe(0)
  })
})
