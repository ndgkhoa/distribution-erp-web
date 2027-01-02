import { beforeEach, describe, expect, it } from 'vitest'

import type { SalesOrder, StockLine } from '#mock-api/generated/types.gen.ts'
import {
  zProblem,
  zSalesOrder,
  zSalesOrderPage,
  zSession,
  zStockPage,
  zStockTransfer,
} from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const PRODUCT_ID = 'product-gv-004'
const SALT = { product_id: PRODUCT_ID, unit_id: 'unit-carton', quantity: 2, discount_percent: 5 }
const REQUEST = {
  customer_id: 'partner-8',
  warehouse_id: 'wh-hcm',
  delivery_address: '12 Lê Lợi, Quận 1',
  expected_on: '2027-01-10',
  note: null,
  lines: [SALT],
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

async function orderFrom(response: Promise<Response>): Promise<SalesOrder> {
  return zSalesOrder.parse(await (await response).json())
}

async function codeFrom(response: Promise<Response>): Promise<string> {
  return zProblem.parse(await (await response).json()).code
}

async function write(user = 'sales', changes: Partial<typeof REQUEST> = {}): Promise<SalesOrder> {
  return orderFrom(sendAs(user, 'POST /v1/sales-orders', { ...REQUEST, ...changes }))
}

function sendStep(user: string, order: SalesOrder, name: string): Promise<Response> {
  const body = { version: order.version, reason: 'Khách đổi ý' }
  return sendAs(user, `POST /v1/sales-orders/${order.id}/${name}`, body)
}

async function step(user: string, order: SalesOrder, name: string): Promise<SalesOrder> {
  return orderFrom(sendStep(user, order, name))
}

async function readStock(): Promise<StockLine | undefined> {
  const path = `/v1/stock?product_id=${PRODUCT_ID}&warehouse_id=wh-hcm`
  return zStockPage.parse(await (await sendAs('manager', `GET ${path}`)).json()).items[0]
}

describe('/v1/sales-orders', () => {
  it('sells at the price of the product, in the unit chosen', async () => {
    const order = await write()

    expect(order.lines).toMatchObject([
      { factor: 40, ordered: 80, open: 80, delivered: 0, unit_price: 232_000, vat_percent: 5 },
    ])
    expect(order.totals).toMatchObject({ net: 440_800, vat: 22_040, total: 462_840 })
  })

  it('reserves on confirming and releases on closing or cancelling', async () => {
    const before = await readStock()
    const first = await step('sales', await write(), 'confirm')
    const second = await step('sales', await write(), 'confirm')
    const held = await readStock()
    await step('sales', first, 'cancel')
    await step('sales', second, 'close')

    expect(held).toMatchObject({ on_hand: before?.on_hand, reserved: 160 })
    expect(held?.available).toBe((before?.available ?? 0) - 160)
    expect(await readStock()).toEqual(before)
  })

  it('confirms one of two orders for the last goods and names the short line of the other', async () => {
    const { available } = (await readStock()) ?? {}
    const second = await write()
    const unitId = second.lines[0]?.units[0]?.unit.id ?? ''
    const first = await write('sales', { lines: [{ ...SALT, unit_id: unitId, quantity: available ?? 0 }] })
    await step('sales', first, 'confirm')
    const problem = zProblem.parse(await (await sendStep('sales', second, 'confirm')).json())
    const seen = await orderFrom(sendAs('sales', `GET /v1/sales-orders/${second.id}`))

    expect(problem).toMatchObject({ code: 'insufficient_stock', details: { product_ids: [PRODUCT_ID] } })
    expect(seen.allowed_actions).toContainEqual({
      action: 'confirm',
      allowed: false,
      reason: 'insufficient_stock',
    })
    expect(seen.lines[0]?.available).toBe(0)
  })

  it('keeps reserved goods from a transfer', async () => {
    const { on_hand } = (await readStock()) ?? { on_hand: 0 }
    await step('sales', await write(), 'confirm')
    const body = {
      from_warehouse_id: 'wh-hcm',
      to_warehouse_id: 'wh-hn',
      note: null,
      lines: [{ product_id: PRODUCT_ID, quantity: on_hand - 79 }],
    }
    const response = await sendAs('warehouse.hcm', 'POST /v1/stock-transfers', body)
    const transfer = zStockTransfer.parse(await response.json())
    const dispatch = `POST /v1/stock-transfers/${transfer.id}/dispatch`

    expect(transfer.lines[0]?.available).toBe(on_hand - 80)
    expect(await codeFrom(sendAs('warehouse.hcm', dispatch, { version: transfer.version }))).toBe(
      'stock_reserved',
    )
    expect((await readStock())?.on_hand).toBe(on_hand)
  })

  it('needs sale.override for a discount above the limit', async () => {
    const lines = [{ ...SALT, discount_percent: 10.01 }]
    const response = await sendAs('sales', 'POST /v1/sales-orders', { ...REQUEST, lines })

    expect(zProblem.parse(await response.json()).errors).toEqual([
      { field: 'lines[0].discount_percent', code: 'discount_above_limit' },
    ])
    expect((await write('manager', { lines })).lines[0]?.discount_percent).toBe(10.01)
    expect((await write('sales', { lines: [{ ...SALT, discount_percent: 10 }] })).status).toBe('draft')
  })

  it('lets sales staff keep, not raise, a discount the manager gave', async () => {
    const draft = await write()
    const path = `PATCH /v1/sales-orders/${draft.id}`
    const given = [{ ...SALT, discount_percent: 15 }]
    const raised = [{ ...SALT, discount_percent: 16 }]
    await sendAs('manager', path, { ...REQUEST, lines: given, version: 1 })

    expect(await codeFrom(sendAs('sales', path, { ...REQUEST, lines: raised, version: 2 }))).toBe(
      'validation_failed',
    )
    expect((await orderFrom(sendAs('sales', path, { ...REQUEST, lines: given, version: 2 }))).version).toBe(3)
  })

  it('keeps the price of a draft when the product becomes dearer', async () => {
    const draft = await write()
    await sendAs('manager', `PATCH /v1/products/${PRODUCT_ID}`, { sale_price: 9000 })
    const body = { ...REQUEST, lines: [{ ...SALT, quantity: 3 }], version: 1 }
    const edited = await orderFrom(sendAs('sales', `PATCH /v1/sales-orders/${draft.id}`, body))

    expect(edited.lines[0]?.unit_price).toBe(232_000)
    expect((await write()).lines[0]?.unit_price).toBe(360_000)
  })

  it('hides orders of colleagues from sales staff and of other warehouses from storekeepers', async () => {
    const colleague = await write('manager')
    const page = zSalesOrderPage.parse(await (await sendAs('sales', 'GET /v1/sales-orders')).json())

    expect(await codeFrom(sendAs('sales', `GET /v1/sales-orders/${colleague.id}`))).toBe('not_found')
    expect(await codeFrom(sendStep('sales', colleague, 'confirm'))).toBe('not_found')
    expect(new Set(page.items.map(({ created_by }) => created_by.id))).toEqual(new Set(['user-sales']))
    expect(await codeFrom(sendAs('warehouse.hn', `GET /v1/sales-orders/${colleague.id}`))).toBe('not_found')
    expect(await codeFrom(sendAs('buyer', 'GET /v1/sales-orders'))).toBe('forbidden')
  })

  it.each([
    { changes: { customer_id: 'partner-1' }, field: 'customer_id' },
    { changes: { customer_id: 'partner-17' }, field: 'customer_id' },
    { changes: { warehouse_id: 'wh-transit' }, field: 'warehouse_id' },
    { changes: { lines: [{ ...SALT, product_id: 'product-du-008' }] }, field: 'lines[0].product_id' },
  ])('refuses $changes', async ({ changes, field }) => {
    const response = await sendAs('sales', 'POST /v1/sales-orders', { ...REQUEST, ...changes })

    expect(zProblem.parse(await response.json()).errors).toEqual([{ field, code: 'not_available' }])
  })

  it('takes the VAT rate of the day a draft is confirmed', async () => {
    const page = zSalesOrderPage.parse(
      await (await sendAs('sales', 'GET /v1/sales-orders?status=draft')).json(),
    )
    const draft = await orderFrom(sendAs('sales', `GET /v1/sales-orders/${page.items[0]?.id}`))
    const confirmed = await step('sales', draft, 'confirm')

    expect(draft.ordered_on).toBe('2026-12-31')
    expect(draft.lines.map(({ vat_percent }) => vat_percent)).toEqual([8, 8])
    expect(confirmed.lines.map(({ vat_percent }) => vat_percent)).toEqual([10, 10])
    expect(confirmed.history.at(-1)?.changes.map(({ attribute }) => attribute)).toEqual([
      'vat_percent',
      'vat_percent',
      undefined,
    ])
  })

  it('is not confirmed with a product that was stopped', async () => {
    const order = await write()
    await sendAs('manager', `PATCH /v1/products/${PRODUCT_ID}`, { status: 'stopped' })

    expect(await codeFrom(sendStep('sales', order, 'confirm'))).toBe('product_stopped')
  })

  it('needs an active customer to be confirmed, and keeps who was sold to', async () => {
    const order = await write()
    await sendAs('sales', 'PATCH /v1/partners/partner-8', { status: 'inactive' })

    expect(await codeFrom(sendStep('sales', order, 'confirm'))).toBe('customer_inactive')
    expect(await codeFrom(sendAs('sales', 'DELETE /v1/partners/partner-8'))).toBe('record_in_use')
  })
})
