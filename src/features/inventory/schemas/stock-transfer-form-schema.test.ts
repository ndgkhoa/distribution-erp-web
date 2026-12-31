import { describe, expect, it } from 'vitest'

import {
  addLine,
  isOverAvailable,
  toTransferFormValues,
  toTransferRequest,
  zStockTransferForm,
} from '@/features/inventory/schemas/stock-transfer-form-schema'

const PRODUCT = { id: 'p1', sku: 'DU-001', name: 'Nước suối', unit: 'Chai', reorder_point: 0 }
const VALUES = {
  from_warehouse_id: 'wh-1',
  to_warehouse_id: 'wh-2',
  note: ' ',
  lines: [{ product: PRODUCT, available: 5, quantity: '1.200' }],
}

function codesOf(values: typeof VALUES): string[] {
  return zStockTransferForm.safeParse(values).error?.issues.map(({ message }) => message) ?? []
}

describe('stock transfer form', () => {
  it('sends quantities as numbers and no blank note', () => {
    expect(toTransferRequest(VALUES)).toEqual({
      from_warehouse_id: 'wh-1',
      to_warehouse_id: 'wh-2',
      note: null,
      lines: [{ product_id: 'p1', quantity: 1200 }],
    })
  })

  it('starts empty from the warehouse of the user', () => {
    expect(toTransferFormValues(undefined, 'wh-1')).toMatchObject({ from_warehouse_id: 'wh-1', lines: [] })
  })

  it('lists a product once', () => {
    expect(addLine(VALUES.lines, PRODUCT, 5)).toEqual(VALUES.lines)
  })

  it('knows a quantity above what is available', () => {
    expect(VALUES.lines.map(isOverAvailable)).toEqual([true])
  })

  it('needs lines, quantities and two warehouses', () => {
    expect(codesOf(VALUES)).toEqual([])
    expect(codesOf({ ...VALUES, lines: [] })).toEqual(['lines_required'])
    expect(codesOf({ ...VALUES, to_warehouse_id: 'wh-1' })).toEqual(['same_warehouse'])
    expect(codesOf({ ...VALUES, lines: [{ product: PRODUCT, available: 5, quantity: '0' }] })).toEqual([
      'invalid',
    ])
  })
})
