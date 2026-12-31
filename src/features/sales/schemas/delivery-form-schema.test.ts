import { describe, expect, it } from 'vitest'

import { toDeliveryContent, zDeliveryForm } from '@/features/sales/schemas/delivery-form-schema'

const PRODUCT = { id: 'p1', sku: 'DU-001', name: 'Nước suối', unit: 'Chai', reorder_point: 0 }
const LINE = { product: PRODUCT, open: 1200, quantity: '1.000' }
const EMPTY = { ...LINE, product: { ...PRODUCT, id: 'p2' }, quantity: '' }

describe('delivery form', () => {
  it('sends the products that leave', () => {
    expect(toDeliveryContent({ recipient: ' Phúc ', note: ' ', lines: [LINE, EMPTY] })).toEqual({
      recipient: 'Phúc',
      note: null,
      lines: [{ product_id: 'p1', quantity: 1000 }],
    })
  })

  it.each([
    { lines: [LINE, EMPTY], codes: [] },
    { lines: [EMPTY], codes: ['goods_required'] },
    { lines: [{ ...LINE, quantity: '1201' }], codes: ['over_open'] },
    { lines: [{ ...LINE, quantity: '1,5' }], codes: ['invalid'] },
  ])('answers $codes', ({ lines, codes }) => {
    const { error } = zDeliveryForm.safeParse({ recipient: '', note: '', lines })
    expect(error?.issues.map(({ message }) => message) ?? []).toEqual(codes)
  })
})
