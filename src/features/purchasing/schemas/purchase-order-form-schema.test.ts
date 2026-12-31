import { describe, expect, it } from 'vitest'

import type { PurchaseOrderFormLine } from '@/features/purchasing/schemas/purchase-order-form-schema'
import {
  amountOf,
  changeUnit,
  toOrderFormValues,
  toOrderRequest,
  totalsOf,
  vatPercentOn,
  zPurchaseOrderForm,
} from '@/features/purchasing/schemas/purchase-order-form-schema'
import { zPurchaseOrder, zSession } from '@/shared/api/generated/zod.gen'
import { TestApi } from '#mock-api/testing/test-api.ts'

const LINE: PurchaseOrderFormLine = {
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
const VALUES = {
  supplier: { id: 'partner-1', name: 'Hồ Mây' },
  warehouse_id: 'wh-hcm',
  expected_on: '',
  note: ' ',
  lines: [LINE],
}

describe('purchase order form', () => {
  it('shows the totals the API computes', async () => {
    const api = await TestApi.start()
    const session = zSession.parse(await (await api.signIn('buyer@erp.example')).json())
    const lines = [
      LINE,
      { ...LINE, product_id: 'product-du-003', quantity: '3', unit_price: '151333', discount: '12.5' },
    ]
    const response = await api.send('POST', '/v1/purchase-orders', {
      token: session.access_token,
      body: toOrderRequest({ ...VALUES, lines }),
      idempotencyKey: 'form',
    })
    const order = zPurchaseOrder.parse(await response.json())
    const shown = totalsOf(lines)

    expect([shown.net.amount, shown.vat.amount, shown.total.amount]).toEqual([
      order.totals?.net,
      order.totals?.vat,
      order.totals?.total,
    ])
    expect(toOrderRequest(toOrderFormValues(order))).toEqual(toOrderRequest({ ...VALUES, lines }))
  })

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

  it.each([
    { changes: {}, codes: [] },
    { changes: { supplier: null }, codes: ['required'] },
    { changes: { lines: [] }, codes: ['lines_required'] },
    { changes: { lines: [{ ...LINE, quantity: '0', discount: '101' }] }, codes: ['invalid', 'invalid'] },
  ])('answers $codes', ({ changes, codes }) => {
    const issues = zPurchaseOrderForm.safeParse({ ...VALUES, ...changes }).error?.issues ?? []
    expect(issues.map(({ message }) => message)).toEqual(codes)
  })
})
