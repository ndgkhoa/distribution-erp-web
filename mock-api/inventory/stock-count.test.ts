import { describe, expect, it } from 'vitest'

import type { RecordedStock, StockCountLine } from '#mock-api/inventory/stock-count.ts'
import { StockCount } from '#mock-api/inventory/stock-count.ts'

const REASON = 'Vỡ khi xếp hàng'
const STOCK: RecordedStock = new Map(
  Object.entries({ a: 10, b: 5, c: 3, d: 1 }).map(([id, onHand]) => [id, { onHand, value: onHand * 100 }]),
)
const COUNTER = { counterId: 'counter', stock: STOCK }

function lineOf(productId: string, recordedQty: number): StockCountLine {
  return {
    productId,
    recordedQty,
    recordedValue: recordedQty * 100,
    purchasePrice: 120,
    countedQty: null,
    reason: null,
  }
}

function openCount(lines = [lineOf('a', 10), lineOf('b', 5)]): StockCount {
  return StockCount.open({
    id: 'count-1',
    number: 'SC-2027-00001',
    warehouseId: 'wh-1',
    categoryName: null,
    note: null,
    createdBy: 'counter',
    createdAt: '2027-01-04T02:00:00Z',
    lines,
  })
}

function submittedCount(): StockCount {
  const count = openCount()
  count.enter([{ productId: 'a', countedQty: 8, reason: REASON }], COUNTER)
  count.submit()
  return count
}

describe('StockCount', () => {
  it('needs something to count', () => {
    expect(() => openCount([])).toThrow('count_has_no_products')
  })

  it('returns what changed, and nothing the second time', () => {
    const count = openCount()
    const entry = { productId: 'a', countedQty: 8, reason: REASON }

    expect(count.enter([entry], COUNTER)).toEqual([
      { field: 'a', from: null, to: 8 },
      { field: 'a', attribute: 'reason', from: null, to: REASON },
    ])
    expect(count.enter([entry], COUNTER)).toEqual([])
    expect(count.toProps().version).toBe(2)
  })

  it('compares a quantity with the stock on hand when it was entered', () => {
    const count = openCount()
    const stock = new Map([['a', { onHand: 7, value: 700 }]])
    count.enter([{ productId: 'a', countedQty: 7, reason: REASON }], { counterId: 'counter', stock })
    expect(count.movements()).toEqual([])

    count.enter([{ productId: 'a', countedQty: 7, reason: null }], COUNTER)
    expect(count.toProps().lines[0]).toMatchObject({ recordedQty: 7, recordedValue: 700 })

    count.enter([{ productId: 'a', countedQty: 8, reason: REASON }], COUNTER)
    expect(count.toProps().lines[0]).toMatchObject({ recordedQty: 10, countedQty: 8 })
  })

  it('follows the stock of the lines that are not counted yet', () => {
    const count = openCount()
    count.enter([{ productId: 'a', countedQty: 10, reason: null }], COUNTER)
    count.track(
      new Map([
        ['a', { onHand: 1, value: 100 }],
        ['b', { onHand: 2, value: 200 }],
      ]),
    )

    expect(count.toProps().lines.map(({ recordedQty }) => recordedQty)).toEqual([10, 2])
    expect(count.toProps().version).toBe(2)
  })

  it('drops the reason of a line without a difference', () => {
    const count = openCount()
    count.enter([{ productId: 'a', countedQty: 10, reason: REASON }], COUNTER)

    expect(count.toProps().lines[0]).toMatchObject({ countedQty: 10, reason: null })
  })

  it('refuses a product it does not have', () => {
    expect(() => openCount().enter([{ productId: 'z', countedQty: 1, reason: null }], COUNTER)).toThrow(
      'line_not_found',
    )
  })

  it('is sent only when something is counted and every difference has a reason', () => {
    const count = openCount()
    expect(() => {
      count.submit()
    }).toThrow('nothing_counted')

    count.enter([{ productId: 'a', countedQty: 8, reason: ' ' }], COUNTER)
    expect(() => {
      count.submit()
    }).toThrow('difference_reason_missing')
  })

  it('moves only the differences', () => {
    const count = openCount([lineOf('a', 10), lineOf('b', 5), lineOf('c', 3), lineOf('d', 1)])
    count.enter(
      [
        { productId: 'a', countedQty: 8, reason: REASON },
        { productId: 'b', countedQty: 6, reason: REASON },
        { productId: 'c', countedQty: 3, reason: null },
      ],
      COUNTER,
    )

    expect(count.movements()).toEqual([
      { direction: 'out', warehouseId: 'wh-1', productId: 'a', quantity: 2 },
      { direction: 'found', warehouseId: 'wh-1', productId: 'b', quantity: 1, purchasePrice: 120 },
    ])
  })

  it('is never approved by somebody who counted', () => {
    const count = openCount()
    count.enter([{ productId: 'a', countedQty: 8, reason: REASON }], { counterId: 'helper', stock: STOCK })
    count.submit()

    for (const userId of ['counter', 'helper']) {
      expect(() => {
        count.approve(userId)
      }).toThrow('self_approval_forbidden')
    }
    count.approve('manager')
    expect(count.toProps().status).toBe('posted')
  })

  it('is entered only as a draft', () => {
    const count = submittedCount()
    const entries = [{ productId: 'a', countedQty: 9, reason: REASON }]
    expect(() => count.enter(entries, COUNTER)).toThrow('invalid_state')

    count.reject()
    expect(count.enter(entries, COUNTER)).toEqual([{ field: 'a', from: 8, to: 9 }])
  })

  it('stays cancelled', () => {
    const count = submittedCount()
    count.cancel()

    expect(() => {
      count.approve('manager')
    }).toThrow('invalid_state')
  })
})
