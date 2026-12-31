import { describe, expect, it } from 'vitest'

import { toReceiptContent, zGoodsReceiptForm } from '@/features/purchasing/schemas/goods-receipt-form-schema'

const PRODUCT = { id: 'p1', sku: 'DU-001', name: 'Nước suối', unit: 'Chai', reorder_point: 0 }
const LINE = { product: PRODUCT, open: 1200, accepted: '1.000', rejected: '20' }
const EMPTY = { ...LINE, product: { ...PRODUCT, id: 'p2' }, accepted: '', rejected: '0' }

describe('goods receipt form', () => {
  it('sends the products that arrived', () => {
    expect(toReceiptContent({ delivery_note: ' HM-1 ', note: ' ', lines: [LINE, EMPTY] })).toEqual({
      delivery_note: 'HM-1',
      note: null,
      lines: [{ product_id: 'p1', accepted: 1000, rejected: 20 }],
    })
  })

  it.each([
    { lines: [LINE, EMPTY], codes: [] },
    { lines: [EMPTY], codes: ['goods_required'] },
    { lines: [{ ...LINE, rejected: '201' }], codes: ['over_open'] },
    { lines: [{ ...LINE, accepted: '1,5' }], codes: ['invalid'] },
  ])('answers $codes', ({ lines, codes }) => {
    const { error } = zGoodsReceiptForm.safeParse({ delivery_note: '', note: '', lines })
    expect(error?.issues.map(({ message }) => message) ?? []).toEqual(codes)
  })
})
