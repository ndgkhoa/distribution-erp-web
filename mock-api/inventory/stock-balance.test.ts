import { describe, expect, it } from 'vitest'

import { StockBalance } from '#mock-api/inventory/stock-balance.ts'

function stockOf(onHand: number, value: number): StockBalance {
  return StockBalance.restore({ warehouseId: 'wh', productId: 'product', onHand, value })
}

describe('StockBalance', () => {
  it('averages the cost of what is received', () => {
    const balance = StockBalance.empty('wh', 'product')
    balance.receive(10, 1000)
    balance.receive(10, 1200)

    expect(balance.averageCost).toBe(110)
  })

  it('issues at the average and leaves it unchanged', () => {
    const balance = stockOf(20, 2200)

    expect(balance.issue(5)).toBe(550)
    expect(balance.averageCost).toBe(110)
  })

  it('leaves no value behind when the last piece goes', () => {
    const balance = stockOf(3, 100)
    const issued = [balance.issue(1), balance.issue(1), balance.issue(1)]

    expect(issued).toEqual([33, 34, 33])
    expect(balance.toProps()).toMatchObject({ onHand: 0, value: 0 })
  })

  it('takes back goods at the value they came in with', () => {
    const balance = stockOf(20, 2200)

    expect(balance.takeBack(10, 1200)).toBe(1200)
    expect(balance.averageCost).toBe(100)
  })

  it('takes back no more value than there is', () => {
    expect(stockOf(10, 1100).takeBack(10, 1200)).toBe(1100)
    expect(stockOf(11, 1100).takeBack(10, 1200)).toBe(1100)
  })

  it('refuses to go below zero', () => {
    expect(() => stockOf(4, 400).issue(5)).toThrow('insufficient_stock')
    expect(() => stockOf(4, 400).takeBack(5, 100)).toThrow('insufficient_stock')
  })

  it.each([0, -1, 1.5])('refuses the quantity %d', (quantity) => {
    expect(() => stockOf(4, 400).issue(quantity)).toThrow('invalid_quantity')
    expect(() => {
      stockOf(4, 400).receive(quantity, 100)
    }).toThrow('invalid_quantity')
  })
})

describe('goods found', () => {
  it('take the average cost, or the purchase price when nothing is on hand', () => {
    expect(stockOf(10, 1000).find(2, 150)).toBe(200)
    expect(StockBalance.empty('wh', 'product').find(2, 150)).toBe(300)
  })
})
