import { describe, expect, it } from 'vitest'

import {
  toOrderFormValues,
  toOrderRequest,
  zPurchaseOrderForm,
} from '@/features/purchasing/schemas/purchase-order-form-schema'
import { zPurchaseOrder, zSession } from '@/shared/api/generated/zod.gen'
import type { OrderFormLine } from '@/shared/lib/order-line'
import { totalsOf } from '@/shared/lib/order-line'
import { TestApi } from '#mock-api/testing/test-api.ts'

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

    expect(totalsOf(lines)).toEqual(order.totals)
    expect(toOrderRequest(toOrderFormValues(order))).toEqual(toOrderRequest({ ...VALUES, lines }))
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
