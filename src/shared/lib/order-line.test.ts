import { describe, expect, it } from 'vitest'

import type { OrderFormLine } from '@/shared/lib/order-line'
import { amountOf, changeUnit, vatPercentOn } from '@/shared/lib/order-line'

const LINE: OrderFormLine = {
  product_id: 'product-du-001',
  name: 'Nước suối',
  sku: 'DU-001',
  units: [
    { id: 'unit-bottle', name: 'Chai', factor: 1 },
    { id: 'unit-carton', name: 'Thùng', factor: 24 },
  ],
  unit_id: 'unit-carton',
  quantity: '7',
  unit_price: '76.801',
  discount: '3,33',
  vat_percent: 10,
}

describe('order line', () => {
  it('keeps the price of a base unit when the unit changes', () => {
    expect(changeUnit({ ...LINE, unit_price: '76.800' }, 'unit-bottle').unit_price).toBe('3200')
    expect(changeUnit({ ...LINE, unit_price: 'x' }, 'unit-bottle').unit_price).toBe('x')
  })

  it('has no amount until a line is complete', () => {
    expect(amountOf({ ...LINE, quantity: '' })).toBeUndefined()
    expect(amountOf({ ...LINE, quantity: '2', discount: '' })).toBe(153_602)
  })

  it('takes the VAT rate valid on a day', () => {
    const rate = { id: 'r', status: 'current' } as const
    const category = {
      id: 'c',
      name: 'Phổ thông',
      rates: [
        { ...rate, percent: 10, valid_from: '2027-01-01', valid_to: null },
        { ...rate, percent: 8, valid_from: '2025-07-01', valid_to: '2026-12-31' },
      ],
    }

    expect(
      ['2026-12-31', '2027-01-01', '2020-01-01'].map((day) => vatPercentOn([category], 'c', day)),
    ).toEqual([8, 10, undefined])
  })
})
