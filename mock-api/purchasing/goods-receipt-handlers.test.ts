import { beforeEach, describe, expect, it } from 'vitest'

import type { GoodsReceipt, PurchaseOrder } from '#mock-api/generated/types.gen.ts'
import { zGoodsReceipt, zProblem, zPurchaseOrder, zSession, zStockPage } from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const WATER = 'product-du-001'
const TEA = 'product-du-003'
const LINE = { unit_id: 'unit-carton', unit_price: 100_000, discount_percent: 0 }

let api: TestApi
let order: PurchaseOrder

async function sendAs(user: string, request: string, body?: unknown): Promise<Response> {
  const [method = '', path = ''] = request.split(/ (.*)/)
  const token = zSession.parse(await (await api.signIn(`${user}@erp.example`)).json()).access_token
  return api.send(method, path, { token, body, idempotencyKey: crypto.randomUUID() })
}

async function orderFrom(response: Promise<Response>): Promise<PurchaseOrder> {
  return zPurchaseOrder.parse(await (await response).json())
}

async function receiptFrom(response: Promise<Response>): Promise<GoodsReceipt> {
  return zGoodsReceipt.parse(await (await response).json())
}

async function codeFrom(response: Promise<Response>): Promise<string> {
  return zProblem.parse(await (await response).json()).code
}

function toRequest(accepted: number, rejected = 0, productId = WATER) {
  const lines = [{ product_id: productId, accepted, rejected }]
  return { order_id: order.id, delivery_note: 'HM-0815', note: null, lines }
}

function sendReceipt(...content: Parameters<typeof toRequest>): Promise<Response> {
  return sendAs('warehouse.hcm', 'POST /v1/goods-receipts', toRequest(...content))
}

function sendStep(user: string, receipt: GoodsReceipt, name: string): Promise<Response> {
  const body = { version: receipt.version, reason: 'Nhập nhầm phiếu' }
  return sendAs(user, `POST /v1/goods-receipts/${receipt.id}/${name}`, body)
}

async function receive(accepted: number, rejected = 0, productId = WATER): Promise<GoodsReceipt> {
  const draft = await receiptFrom(sendReceipt(accepted, rejected, productId))
  return receiptFrom(sendStep('warehouse.hcm', draft, 'post'))
}

async function currentOrder(): Promise<PurchaseOrder> {
  return orderFrom(sendAs('buyer', `GET /v1/purchase-orders/${order.id}`))
}

async function stockIn(warehouseId: string): Promise<[number, number]> {
  const { onHand = 0, value = 0 } = (await api.database.stockBalances.get([warehouseId, WATER])) ?? {}
  return [onHand, value]
}

beforeEach(async () => {
  api = await TestApi.start()
  const lines = [
    { ...LINE, product_id: WATER, quantity: 7 },
    { ...LINE, product_id: TEA, quantity: 1 },
  ]
  const body = { supplier_id: 'partner-1', warehouse_id: 'wh-hcm', expected_on: null, note: null, lines }
  const draft = await orderFrom(sendAs('buyer', 'POST /v1/purchase-orders', body))
  const path = `POST /v1/purchase-orders/${draft.id}`
  await sendAs('buyer', `${path}/submit`, { version: 1 })
  order = await orderFrom(sendAs('manager', `${path}/approve`, { version: 2 }))
})

describe('/v1/goods-receipts', () => {
  it('puts accepted goods in stock at the order price, and rejected ones in quarantine', async () => {
    const [onHand, value] = await stockIn('wh-hcm')
    const receipt = await receive(50, 6)

    expect(receipt.status).toBe('posted')
    expect(await stockIn('wh-hcm')).toEqual([onHand + 50, value + 208_333])
    expect(await stockIn('wh-hcm-quarantine')).toEqual([6, 0])
    const stock = zStockPage.parse(await (await sendAs('manager', 'GET /v1/stock?q=DU-001')).json())
    expect(stock.items.find(({ warehouse }) => warehouse.id === 'wh-hcm-quarantine')).toMatchObject({
      on_hand: 6,
      available: 0,
      is_low: false,
    })
    expect(await currentOrder()).toMatchObject({ status: 'approved', receipt_status: 'partial' })
    expect((await currentOrder()).lines[0]).toMatchObject({ ordered: 168, received: 50, open: 118 })
  })

  it('adds up to the exact order amount over uneven receipts, and completes the order', async () => {
    const [, before] = await stockIn('wh-hcm')
    for (const quantity of [50, 51, 67]) await receive(quantity)
    const [, after] = await stockIn('wh-hcm')

    expect(after - before).toBe(700_000)
    expect((await currentOrder()).status).toBe('approved')
    await receive(24, 0, TEA)
    expect(await currentOrder()).toMatchObject({ status: 'completed', receipt_status: 'full' })
  })

  it('still adds up when a receipt is cancelled and its goods arrive again', async () => {
    const [, before] = await stockIn('wh-hcm')
    const mistaken = await receive(50)
    await receive(50)
    await sendStep('manager', mistaken, 'cancel')
    await receive(50)
    await receive(68)

    expect((await stockIn('wh-hcm'))[1] - before).toBe(700_000)
  })

  it('posts once when the same request arrives twice', async () => {
    const [onHand] = await stockIn('wh-hcm')
    const draft = await receiptFrom(sendReceipt(10))
    const session = zSession.parse(await (await api.signIn('warehouse.hcm@erp.example')).json())
    const request = { token: session.access_token, body: { version: 1 }, idempotencyKey: 'same' }
    await api.send('POST', `/v1/goods-receipts/${draft.id}/post`, request)
    const repeat = await api.send('POST', `/v1/goods-receipts/${draft.id}/post`, request)

    expect(repeat.status).toBe(200)
    expect((await stockIn('wh-hcm'))[0]).toBe(onHand + 10)
  })

  it('refuses more than is open, also between two drafts', async () => {
    const first = await receiptFrom(sendReceipt(100))
    const second = await receiptFrom(sendReceipt(100))
    await sendStep('warehouse.hcm', first, 'post')

    expect(await codeFrom(sendStep('warehouse.hcm', second, 'post'))).toBe('over_receipt')
    expect(await codeFrom(sendReceipt(60, 9))).toBe('over_receipt')
  })

  it.each([
    { send: () => sendReceipt(0), code: 'receipt_has_no_goods' },
    { send: () => sendReceipt(1, 0, 'product-du-004'), code: 'line_not_found' },
  ])('answers $code', async ({ send, code }) => {
    expect(await codeFrom(send())).toBe(code)
  })

  it('is cancelled by a manager, which reopens the order and takes the goods out', async () => {
    const before = await stockIn('wh-hcm')
    await receive(24, 0, TEA)
    const receipt = await receive(168)
    expect((await currentOrder()).status).toBe('completed')

    expect(await codeFrom(sendStep('warehouse.hcm', receipt, 'cancel'))).toBe('forbidden')
    expect((await receiptFrom(sendStep('manager', receipt, 'cancel'))).status).toBe('cancelled')
    expect(await stockIn('wh-hcm')).toEqual(before)
    expect(await currentOrder()).toMatchObject({ status: 'approved', receipt_status: 'partial' })
    expect((await currentOrder()).history.at(-1)).toMatchObject({ action: 'take_back' })
  })

  it('cannot be cancelled once its goods have left', async () => {
    const receipt = await receive(168)
    const [onHand] = await stockIn('wh-hcm')
    const lines = [{ product_id: WATER, quantity: onHand - 1 }]
    const plan = { from_warehouse_id: 'wh-hcm', to_warehouse_id: 'wh-hn', note: null, lines }
    const created = await sendAs('warehouse.hcm', 'POST /v1/stock-transfers', plan)
    const { id } = await created.json()
    await sendAs('warehouse.hcm', `POST /v1/stock-transfers/${id}/dispatch`, { version: 1 })

    expect(await codeFrom(sendStep('manager', receipt, 'cancel'))).toBe('insufficient_stock')
    expect((await currentOrder()).receipt_status).toBe('partial')
  })

  it('cannot be cancelled while its goods are promised to a customer', async () => {
    const receipt = await receive(168)
    const [onHand] = await stockIn('wh-hcm')
    const cartons = Math.floor(onHand / 24)
    const lines = [{ product_id: WATER, unit_id: 'unit-carton', quantity: cartons, discount_percent: 0 }]
    const body = {
      customer_id: 'partner-8',
      warehouse_id: 'wh-hcm',
      delivery_address: '12 Lê Lợi',
      expected_on: null,
      note: null,
      lines,
    }
    const { id } = await (await sendAs('sales', 'POST /v1/sales-orders', body)).json()
    await sendAs('sales', `POST /v1/sales-orders/${id}/confirm`, { version: 1 })

    expect(await codeFrom(sendStep('manager', receipt, 'cancel'))).toBe('stock_reserved')
    expect((await stockIn('wh-hcm'))[0]).toBe(onHand)
  })

  it('keeps receiving with the warehouse and its costs from the warehouse', async () => {
    const receipt = await receive(10)
    const path = `GET /v1/goods-receipts/${receipt.id}`

    expect(receipt.lines[0]).not.toHaveProperty('value')
    expect((await receiptFrom(sendAs('buyer', path))).lines[0]?.value).toBe(41_667)
    expect(await codeFrom(sendAs('warehouse.hn', path))).toBe('not_found')
    expect(await codeFrom(sendAs('buyer', 'POST /v1/goods-receipts', toRequest(1)))).toBe('forbidden')
  })

  it('sends rejected goods back once, and the order still waits for them', async () => {
    const receipt = await receive(50, 6)
    const returned = await receiptFrom(sendStep('warehouse.hcm', receipt, 'return-rejected'))
    const waiting = await orderFrom(sendAs('buyer', `GET /v1/purchase-orders/${order.id}`))

    expect(receipt.allowed_actions).toEqual([{ action: 'return_rejected', allowed: true }])
    expect(returned).toMatchObject({ rejected_outcome: 'returned', allowed_actions: [] })
    expect(returned.history.at(-1)?.action).toBe('return_rejected')
    expect(await stockIn('wh-hcm-quarantine')).toEqual([0, 0])
    expect(waiting.lines[0]).toMatchObject({ received: 50, open: 118 })
    expect(await codeFrom(sendStep('warehouse.hcm', returned, 'return-rejected'))).toBe('invalid_state')
  })

  it('has rejected goods destroyed only by who may approve purchases', async () => {
    const receipt = await receive(50, 6)
    expect(await codeFrom(sendStep('warehouse.hcm', receipt, 'destroy-rejected'))).toBe('forbidden')

    const destroyed = await receiptFrom(sendStep('manager', receipt, 'destroy-rejected'))
    expect(destroyed.rejected_outcome).toBe('destroyed')
    expect(await stockIn('wh-hcm-quarantine')).toEqual([0, 0])

    const [onHand] = await stockIn('wh-hcm')
    expect((await receiptFrom(sendStep('manager', destroyed, 'cancel'))).status).toBe('cancelled')
    expect(await stockIn('wh-hcm-quarantine')).toEqual([0, 0])
    expect((await stockIn('wh-hcm'))[0]).toBe(onHand - 50)
  })

  it('has nothing to return without rejected goods', async () => {
    const receipt = await receive(50)

    expect(receipt.allowed_actions).toEqual([])
    expect(await codeFrom(sendStep('warehouse.hcm', receipt, 'return-rejected'))).toBe('invalid_state')
  })

  it('takes a corrected draft, and none for an order that is closed', async () => {
    const draft = await receiptFrom(sendReceipt(10))
    const lines = [{ product_id: WATER, accepted: 8, rejected: 2 }]
    const body = { version: 1, delivery_note: null, note: null, lines }
    const edited = await receiptFrom(sendAs('warehouse.hcm', `PATCH /v1/goods-receipts/${draft.id}`, body))
    expect(edited.history.at(-1)?.changes).toEqual([
      { field: 'delivery_note', from: 'HM-0815', to: null },
      { field: 'DU-001', from: '10 / 0', to: '8 / 2' },
    ])

    const step = { version: order.version, reason: 'Hết hàng' }
    await sendAs('buyer', `POST /v1/purchase-orders/${order.id}/close`, step)
    expect(await codeFrom(sendStep('warehouse.hcm', edited, 'post'))).toBe('invalid_state')
  })
})
