import { describe, expect, it } from 'vitest'

import {
  readDifference,
  toCountEntries,
  toCountFormValues,
  zStockCountForm,
} from '@/features/inventory/schemas/stock-count-form-schema'
import type { StockCountLine } from '@/shared/api/generated/types.gen'

const LINE: StockCountLine = {
  product: { id: 'p1', sku: 'DU-001', name: 'Nước suối', unit: 'Chai', reorder_point: 0 },
  recorded: 1666,
  counted: null,
  difference: null,
  reason: null,
}

describe('stock count form', () => {
  it('keeps a blank line uncounted, and zero as a count', () => {
    const values = toCountFormValues([LINE])

    expect(toCountEntries([LINE], values)).toEqual([{ product_id: 'p1', counted: null, reason: null }])
    expect(readDifference(LINE, { counted: '', reason: '' })).toBeNull()
    expect(readDifference(LINE, { counted: '0', reason: '' })).toBe(-1666)
  })

  it.each(['1660', '1.660', '1,660', ' 1660 '])('reads %s', (counted) => {
    expect(readDifference(LINE, { counted, reason: '' })).toBe(-6)
  })

  it.each(['-1', '1.5', 'abc', '99999999'])('refuses %s', (counted) => {
    expect(zStockCountForm.safeParse({ lines: [{ counted, reason: '' }] }).success).toBe(false)
  })
})
