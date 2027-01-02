import { beforeEach, describe, expect, it } from 'vitest'

import type { PurchaseOrder } from '#mock-api/generated/types.gen.ts'
import {
  zProblem,
  zPurchaseOrder,
  zPurchaseOrderPage,
  zSession,
  zSettings,
  zStockPage,
} from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const WATER = {
  product_id: 'product-du-001',
  unit_id: 'unit-carton',
  quantity: 10,
  unit_price: 76_800,
  discount_percent: 2.5,
}
const REQUEST = {
  supplier_id: 'partner-1',
  warehouse_id: 'wh-hcm',
  expected_on: '2027-01-10',
  note: null,
  lines: [WATER],
}

let api: TestApi

beforeEach(async () => {
  api = await TestApi.start()
})

async function sendAs(user: string, request: string, body?: unknown): Promise<Response> {
  const [method = '', path = ''] = request.split(/ (.*)/)
  const token = zSession.parse(await (await api.signIn(`${user}@erp.example`)).json()).access_token
  return api.send(method, path, { token, body, idempotencyKey: crypto.randomUUID() })
}

async function orderFrom(response: Promise<Response>): Promise<PurchaseOrder> {
  return zPurchaseOrder.parse(await (await response).json())
}

async function codeFrom(response: Promise<Response>): Promise<string> {
  return zProblem.parse(await (await response).json()).code
}

async function write(user = 'buyer', changes: Partial<typeof REQUEST> = {}): Promise<PurchaseOrder> {
  return orderFrom(sendAs(user, 'POST /v1/purchase-orders', { ...REQUEST, ...changes }))
}

function sendStep(user: string, order: PurchaseOrder, name: string): Promise<Response> {
  const body = { version: order.version, reason: 'Giá cao hơn báo giá' }
  return sendAs(user, `POST /v1/purchase-orders/${order.id}/${name}`, body)
}

async function step(user: string, order: PurchaseOrder, name: string): Promise<PurchaseOrder> {
  return orderFrom(sendStep(user, order, name))
}

async function approved(): Promise<PurchaseOrder> {
  return step('manager', await step('buyer', await write(), 'submit'), 'approve')
}

describe('/v1/purchase-orders', () => {
  it('prices the lines and takes the VAT rate of the day', async () => {
    const order = await write()

    expect(order.lines).toMatchObject([
      { factor: 24, ordered: 240, open: 240, received: 0, vat_percent: 10, amount: 748_800 },
    ])
    expect(order.totals).toMatchObject({ net: 748_800, vat: 74_880, total: 823_680 })
  })

  it('goes from the buyer to the manager and counts as incoming', async () => {
    const order = await approved()
    const stock = zStockPage.parse(
      await (await sendAs('buyer', 'GET /v1/stock?product_id=product-du-001&warehouse_id=wh-hcm')).json(),
    )

    expect(order.status).toBe('approved')
    expect(order.history.map(({ action }) => action)).toEqual(['create', 'submit', 'approve'])
    expect(stock.items[0]?.incoming).toBe(240)
  })

  it.each(['admin', 'manager'])('never lets %s approve an own order', async (user) => {
    const order = await step(user, await write(user), 'submit')

    expect(order.allowed_actions).toContainEqual({
      action: 'approve',
      allowed: false,
      reason: 'self_approval_forbidden',
    })
    expect(await codeFrom(sendStep(user, order, 'approve'))).toBe('self_approval_forbidden')
  })

  it('never lets a manager approve an order they changed', async () => {
    const draft = await write()
    const edited = await orderFrom(
      sendAs('manager', `PATCH /v1/purchase-orders/${draft.id}`, { ...REQUEST, version: draft.version }),
    )
    const order = await step('buyer', edited, 'submit')

    expect(await codeFrom(sendStep('manager', order, 'approve'))).toBe('self_approval_forbidden')
    expect((await step('manager2', order, 'approve')).status).toBe('approved')
  })

  it('is not submitted with a product that was stopped', async () => {
    const order = await write()
    await sendAs('manager', 'PATCH /v1/products/product-du-001', { status: 'stopped' })

    expect(await codeFrom(sendStep('buyer', order, 'submit'))).toBe('product_stopped')
  })

  it('approves an order below the threshold at once and says so', async () => {
    const settings = zSettings.parse(await (await sendAs('admin', 'GET /v1/settings')).json())
    await sendAs('admin', 'PUT /v1/settings', { ...settings, approval_threshold: 1_000_000 })
    const order = await step('buyer', await write(), 'submit')

    expect(order.status).toBe('approved')
    expect(order.history.map(({ action }) => action)).toEqual(['create', 'submit', 'auto_approve'])
  })

  it('returns a rejected order to its draft with the reason', async () => {
    const order = await step('manager', await step('buyer', await write(), 'submit'), 'reject')

    expect(order.status).toBe('draft')
    expect(order.history.at(-1)).toMatchObject({ action: 'reject', reason: 'Giá cao hơn báo giá' })
  })

  it('hides prices from warehouse staff, and orders of other warehouses', async () => {
    const order = await approved()
    const seen = await orderFrom(sendAs('warehouse.hcm', `GET /v1/purchase-orders/${order.id}`))

    expect(seen.totals).toBeUndefined()
    expect(seen.lines[0]).not.toHaveProperty('unit_price')
    expect(await codeFrom(sendAs('warehouse.hn', `GET /v1/purchase-orders/${order.id}`))).toBe('not_found')
    expect(await codeFrom(sendAs('sales', 'GET /v1/purchase-orders'))).toBe('forbidden')
  })

  it('keeps the total of a change from who sees no costs', async () => {
    const draft = await write()
    const path = `/v1/purchase-orders/${draft.id}`
    const body = {
      ...REQUEST,
      supplier_id: 'partner-2',
      lines: [{ ...WATER, quantity: 5, unit_price: 72_000 }],
      version: 1,
    }
    const edited = await orderFrom(sendAs('buyer', `PATCH ${path}`, body))
    const seen = await orderFrom(sendAs('warehouse.hcm', `GET ${path}`))

    expect(edited.history.at(-1)?.changes).toEqual([
      {
        field: 'supplier',
        from: 'Công ty CP Nước giải khát Hồ Mây',
        to: 'Công ty TNHH Thực phẩm Bếp Nhà',
      },
      { field: 'DU-001', from: '240', to: '120' },
      { field: 'DU-001', attribute: 'unit_price', from: '76800', to: '72000' },
      { field: 'total', from: '823680', to: '386100' },
    ])
    expect(seen.history.at(-1)?.changes.map(({ field }) => field)).toEqual(['supplier', 'DU-001'])
    expect(await codeFrom(sendAs('buyer', `PATCH ${path}`, body))).toBe('version_conflict')
  })

  it.each([
    { changes: { supplier_id: 'nobody' }, field: 'supplier_id' },
    { changes: { warehouse_id: 'wh-transit' }, field: 'warehouse_id' },
    { changes: { lines: [{ ...WATER, unit_id: 'unit-piece' }] }, field: 'lines[0].unit_id' },
    { changes: { lines: [{ ...WATER, product_id: 'nothing' }] }, field: 'lines[0].product_id' },
  ])('refuses $field that cannot be chosen', async ({ changes, field }) => {
    const response = await sendAs('buyer', 'POST /v1/purchase-orders', { ...REQUEST, ...changes })

    expect(zProblem.parse(await response.json()).errors).toEqual([{ field, code: 'not_available' }])
  })

  it('needs an active supplier to be submitted', async () => {
    const order = await write()
    await sendAs('buyer', 'PATCH /v1/partners/partner-1', { status: 'inactive' })

    expect(await codeFrom(sendStep('buyer', order, 'submit'))).toBe('supplier_inactive')
  })

  it('keeps the partner, the product and its conversion once ordered', async () => {
    await write()
    const conversions = [{ unit_id: 'unit-carton', factor: 20 }]
    const change = await sendAs('manager', 'PATCH /v1/products/product-du-001', { conversions })

    expect(await codeFrom(sendAs('buyer', 'DELETE /v1/partners/partner-1'))).toBe('record_in_use')
    expect(zProblem.parse(await change.json()).errors).toEqual([
      { field: 'conversions', code: 'conversion_in_use' },
    ])
  })

  it('finds orders by supplier name without marks', async () => {
    const order = await write()
    const page = zPurchaseOrderPage.parse(
      await (await sendAs('buyer', 'GET /v1/purchase-orders?q=ho%20may&status=draft')).json(),
    )

    expect(page.items.map(({ number }) => number)).toContain(order.number)
  })
})
