import { describe, expect, it } from 'vitest'

import type { StockCountLine } from '#mock-api/inventory/stock-count.ts'
import { StockCount } from '#mock-api/inventory/stock-count.ts'

const REASON = 'Vỡ khi xếp hàng'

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
  count.enter([{ productId: 'a', countedQty: 8, reason: REASON }], 'counter')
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

    expect(count.enter([entry], 'counter')).toEqual([{ field: 'a', from: null, to: 8 }])
    expect(count.enter([entry], 'counter')).toEqual([])
    expect(count.toProps().version).toBe(2)
  })

  it('drops the reason of a line without a difference', () => {
    const count = openCount()
    count.enter([{ productId: 'a', countedQty: 10, reason: REASON }], 'counter')

    expect(count.toProps().lines[0]).toMatchObject({ countedQty: 10, reason: null })
  })

  it('refuses a product it does not have', () => {
    expect(() => openCount().enter([{ productId: 'z', countedQty: 1, reason: null }], 'counter')).toThrow(
      'line_not_found',
    )
  })

  it('is sent only when something is counted and every difference has a reason', () => {
    const count = openCount()
    expect(() => {
      count.submit()
    }).toThrow('nothing_counted')

    count.enter([{ productId: 'a', countedQty: 8, reason: ' ' }], 'counter')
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
      'counter',
    )

    expect(count.movements()).toEqual([
      { direction: 'out', warehouseId: 'wh-1', productId: 'a', quantity: 2 },
      { direction: 'found', warehouseId: 'wh-1', productId: 'b', quantity: 1, purchasePrice: 120 },
    ])
  })

  it('is never approved by somebody who counted', () => {
    const count = openCount()
    count.enter([{ productId: 'a', countedQty: 8, reason: REASON }], 'helper')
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
    expect(() => count.enter(entries, 'counter')).toThrow('invalid_state')

    count.reject()
    expect(count.enter(entries, 'counter')).toHaveLength(1)
  })

  it('stays cancelled', () => {
    const count = submittedCount()
    count.cancel()

    expect(() => {
      count.approve('manager')
    }).toThrow('invalid_state')
  })
})
