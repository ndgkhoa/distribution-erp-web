import { describe, expect, it } from 'vitest'

import {
  toOrderFormValues,
  toOrderRequest,
  zSalesOrderForm,
} from '@/features/sales/schemas/sales-order-form-schema'
import { zSalesOrder, zSession } from '@/shared/api/generated/zod.gen'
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
  unit_price: '108000',
  discount: '3,33',
  vat_percent: 10,
}
const VALUES = {
  customer: { id: 'partner-8', name: 'Phố Xanh' },
  warehouse_id: 'wh-hcm',
  delivery_address: ' 12 Lê Lợi ',
  expected_on: '',
  note: ' ',
  lines: [LINE],
}

describe('sales order form', () => {
  it('shows the totals the API computes', async () => {
    const api = await TestApi.start()
    const session = zSession.parse(await (await api.signIn('sales@erp.example')).json())
    const response = await api.send('POST', '/v1/sales-orders', {
      token: session.access_token,
      body: toOrderRequest(VALUES),
      idempotencyKey: 'form',
    })
    const order = zSalesOrder.parse(await response.json())

    expect(totalsOf([LINE])).toEqual(order.totals)
    expect(toOrderRequest(toOrderFormValues(order))).toEqual(toOrderRequest(VALUES))
  })

  it.each([
    { changes: {}, codes: [] },
    { changes: { customer: null }, codes: ['required'] },
    { changes: { lines: [] }, codes: ['lines_required'] },
    { changes: { lines: [{ ...LINE, quantity: '0', discount: '101' }] }, codes: ['invalid', 'invalid'] },
  ])('answers $codes', ({ changes, codes }) => {
    const issues = zSalesOrderForm.safeParse({ ...VALUES, ...changes }).error?.issues ?? []
    expect(issues.map(({ message }) => message)).toEqual(codes)
  })

  it('needs an address to deliver to', () => {
    expect(zSalesOrderForm.safeParse({ ...VALUES, delivery_address: ' ' }).success).toBe(false)
  })
})
