import { beforeEach, describe, expect, it } from 'vitest'

import type { Delivery, SalesOrder } from '#mock-api/generated/types.gen.ts'
import { zDelivery, zProblem, zSalesOrder, zSession, zStockPage } from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const SALT = 'product-gv-004'
const SUGAR = 'product-gv-005'
const LINE = { unit_id: 'unit-carton', discount_percent: 0 }
const PLACE: [string, string] = ['wh-hcm', SALT]
const STEPS = 60

let api: TestApi
let order: SalesOrder

async function signInAs(user: string): Promise<string> {
  return zSession.parse(await (await api.signIn(`${user}@erp.example`)).json()).access_token
}

async function sendAs(user: string, request: string, body?: unknown): Promise<Response> {
  const [method = '', path = ''] = request.split(/ (.*)/)
  return api.send(method, path, { token: await signInAs(user), body, idempotencyKey: crypto.randomUUID() })
}

async function orderFrom(response: Promise<Response>): Promise<SalesOrder> {
  return zSalesOrder.parse(await (await response).json())
}

async function deliveryFrom(response: Promise<Response>): Promise<Delivery> {
  return zDelivery.parse(await (await response).json())
}

async function codeFrom(response: Promise<Response>): Promise<string> {
  return zProblem.parse(await (await response).json()).code
}

function toRequest(quantity: number, productId = SALT) {
  const lines = [{ product_id: productId, quantity }]
  return { order_id: order.id, recipient: 'Lý Hoàng Phúc', note: null, lines }
}

function sendDelivery(...content: Parameters<typeof toRequest>): Promise<Response> {
  return sendAs('warehouse.hcm', 'POST /v1/deliveries', toRequest(...content))
}

function sendStep(user: string, delivery: Delivery, name: string): Promise<Response> {
  const body = { version: delivery.version, reason: 'Khách trả hàng ngay' }
  return sendAs(user, `POST /v1/deliveries/${delivery.id}/${name}`, body)
}

async function deliver(quantity: number, productId = SALT): Promise<Delivery> {
  const draft = await deliveryFrom(sendDelivery(quantity, productId))
  return deliveryFrom(sendStep('warehouse.hcm', draft, 'post'))
}

async function currentOrder(): Promise<SalesOrder> {
  return orderFrom(sendAs('manager', `GET /v1/sales-orders/${order.id}`))
}

async function readStock(token?: string): Promise<{ onHand: number; value: number; reserved: number }> {
  const path = `/v1/stock?product_id=${SALT}&warehouse_id=wh-hcm`
  const response = await api.send('GET', path, { token: token ?? (await signInAs('manager')) })
  const page = zStockPage.parse(await response.json())
  const { on_hand: onHand = 0, value = 0, reserved = 0 } = page.items[0] ?? {}
  return { onHand, value, reserved }
}

beforeEach(async () => {
  api = await TestApi.start()
  const draft = await orderFrom(
    sendAs('sales', 'POST /v1/sales-orders', {
      customer_id: 'partner-8',
      warehouse_id: 'wh-hcm',
      delivery_address: '12 Lê Lợi, Quận 1',
      expected_on: null,
      note: null,
      lines: [
        { ...LINE, product_id: SALT, quantity: 3 },
        { ...LINE, product_id: SUGAR, quantity: 1 },
      ],
    }),
  )
  order = await orderFrom(sendAs('sales', `POST /v1/sales-orders/${draft.id}/confirm`, { version: 1 }))
})

describe('/v1/deliveries', () => {
  it('lowers stock and reservation together, at the average cost of the moment', async () => {
    const balance = await api.database.stockBalances.get(PLACE)
    if (balance) await api.database.stockBalances.put({ ...balance, value: balance.onHand * 4321 })
    const before = await readStock()
    const delivery = await deliver(50)
    const seen = await deliveryFrom(sendAs('manager', `GET /v1/deliveries/${delivery.id}`))

    expect(await readStock()).toEqual({
      onHand: before.onHand - 50,
      value: before.value - 50 * 4321,
      reserved: before.reserved - 50,
    })
    expect(seen.lines[0]).toMatchObject({ requested: 120, quantity: 50, open: 70, value: 50 * 4321 })
    expect(await currentOrder()).toMatchObject({ status: 'confirmed', delivery_status: 'partial' })
  })

  it('completes the order with the last goods', async () => {
    await deliver(120)
    expect((await currentOrder()).status).toBe('confirmed')
    await deliver(20, SUGAR)
    expect(await currentOrder()).toMatchObject({ status: 'completed', delivery_status: 'full' })
  })

  it('returns the goods at the cost they left with and reserves them again', async () => {
    const before = await readStock()
    await deliver(20, SUGAR)
    const delivery = await deliver(120)
    const balance = await api.database.stockBalances.get(PLACE)
    if (balance) await api.database.stockBalances.put({ ...balance, value: balance.onHand * 9999 })
    const between = await readStock()

    expect(await codeFrom(sendStep('warehouse.hcm', delivery, 'cancel'))).toBe('forbidden')
    await sendStep('manager', delivery, 'cancel')
    const cost = (120 * before.value) / before.onHand
    expect(await readStock()).toEqual({ ...before, value: between.value + cost })
    expect(await currentOrder()).toMatchObject({ status: 'confirmed', delivery_status: 'partial' })
    expect((await currentOrder()).history.at(-1)).toMatchObject({ action: 'undo_delivery' })
  })

  it('returns goods to free stock when the order was closed', async () => {
    const before = await readStock()
    const delivery = await deliver(50)
    const { version } = await currentOrder()
    await sendAs('sales', `POST /v1/sales-orders/${order.id}/close`, { version, reason: 'Đủ rồi' })
    await sendStep('manager', delivery, 'cancel')

    expect(await readStock()).toEqual({ ...before, reserved: before.reserved - 120 })
    expect((await currentOrder()).status).toBe('closed')
  })

  it('posts once when the same request arrives twice', async () => {
    const { onHand } = await readStock()
    const draft = await deliveryFrom(sendDelivery(10))
    const request = { token: await signInAs('warehouse.hcm'), body: { version: 1 }, idempotencyKey: 'same' }
    await api.send('POST', `/v1/deliveries/${draft.id}/post`, request)
    const repeat = await api.send('POST', `/v1/deliveries/${draft.id}/post`, request)

    expect(repeat.status).toBe(200)
    expect((await readStock()).onHand).toBe(onHand - 10)
  })

  it('refuses more than is open, also between two drafts', async () => {
    const first = await deliveryFrom(sendDelivery(100))
    const second = await deliveryFrom(sendDelivery(100))
    await sendStep('warehouse.hcm', first, 'post')

    expect(await codeFrom(sendStep('warehouse.hcm', second, 'post'))).toBe('over_delivery')
    expect(await codeFrom(sendDelivery(21))).toBe('over_delivery')
  })

  it.each([
    { send: () => sendDelivery(0), code: 'delivery_has_no_goods' },
    { send: () => sendDelivery(1, 'product-du-004'), code: 'line_not_found' },
  ])('answers $code', async ({ send, code }) => {
    expect(await codeFrom(send())).toBe(code)
  })

  it('shows sales staff the deliveries of their own orders only, without costs', async () => {
    const delivery = await deliver(10)
    const path = `GET /v1/deliveries/${delivery.id}`

    expect((await deliveryFrom(sendAs('sales', path))).lines[0]).not.toHaveProperty('value')
    expect(await codeFrom(sendAs('warehouse.hn', path))).toBe('not_found')
    expect(await codeFrom(sendAs('sales', 'POST /v1/deliveries', toRequest(1)))).toBe('forbidden')
    await api.database.salesOrders.update(order.id, { createdBy: 'user-manager' })
    await api.database.deliveries.update(delivery.id, { salespersonId: 'user-manager' })
    expect(await codeFrom(sendAs('sales', path))).toBe('not_found')
  })

  it('tells what a corrected draft changed', async () => {
    const draft = await deliveryFrom(sendDelivery(10))
    const lines = [{ product_id: SALT, quantity: 8 }]
    const body = { version: 1, recipient: null, note: null, lines }
    const edited = await deliveryFrom(sendAs('warehouse.hcm', `PATCH /v1/deliveries/${draft.id}`, body))

    expect(edited.history.at(-1)?.changes).toEqual([
      { field: 'recipient', from: draft.recipient, to: null },
      { field: 'GV-004', from: '10', to: '8' },
    ])
  })

  it('keeps reserved equal to what confirmed orders still wait for, whatever happens', async () => {
    const tokens = { manager: await signInAs('manager'), keeper: await signInAs('warehouse.hcm') }
    async function send(token: string, request: string, body: unknown): Promise<Response> {
      const [method = '', path = ''] = request.split(/ (.*)/)
      return api.send(method, path, { token, body, idempotencyKey: crypto.randomUUID() })
    }
    let seed = 7
    function random(limit: number): number {
      seed = (seed * 48_271) % 2_147_483_647
      return Math.floor((seed / 2_147_483_647) * limit)
    }
    const steps = [
      async () => {
        const lines = [{ ...LINE, product_id: SALT, quantity: random(4) + 1 }]
        const body = {
          customer_id: 'partner-10',
          warehouse_id: 'wh-hcm',
          delivery_address: 'Kho',
          expected_on: null,
          note: null,
          lines,
        }
        const { id } = await orderFrom(send(tokens.manager, 'POST /v1/sales-orders', body))
        await send(tokens.manager, `POST /v1/sales-orders/${id}/confirm`, { version: 1 })
      },
      async () => {
        const orders = await api.database.salesOrders.toArray()
        const { id, version } = orders[random(orders.length)] ?? order
        const verb = random(2) === 0 ? 'close' : 'cancel'
        await send(tokens.manager, `POST /v1/sales-orders/${id}/${verb}`, { version, reason: 'Đổi' })
      },
      async () => {
        const orders = await api.database.salesOrders.toArray()
        const { id } = orders[random(orders.length)] ?? order
        const lines = [{ product_id: SALT, quantity: random(60) + 1 }]
        const body = { order_id: id, recipient: null, note: null, lines }
        const response = await send(tokens.keeper, 'POST /v1/deliveries', body)
        if (response.status !== 201) return
        const draft = zDelivery.parse(await response.json())
        await send(tokens.keeper, `POST /v1/deliveries/${draft.id}/post`, { version: 1 })
      },
      async () => {
        const deliveries = await api.database.deliveries.toArray()
        const { id, version } = deliveries[random(deliveries.length)] ?? { id: 'none', version: 1 }
        await send(tokens.manager, `POST /v1/deliveries/${id}/cancel`, { version, reason: 'Trả' })
      },
    ]

    for (let step = 0; step < STEPS; step += 1) {
      await steps[random(steps.length)]?.()
      const orders = await api.database.salesOrders.toArray()
      const waiting = orders
        .filter(({ status, warehouseId }) => status === 'confirmed' && warehouseId === 'wh-hcm')
        .flatMap(({ lines }) => lines.filter(({ productId }) => productId === SALT))
        .reduce((sum, { quantity, factor, doneQty }) => sum + quantity * factor - doneQty, 0)
      const stock = await readStock(tokens.manager)
      expect(stock.reserved).toBe(waiting)
      expect(stock.onHand).toBeGreaterThanOrEqual(stock.reserved)
    }
    const moves = await api.database.stockMovements.where({ productId: SALT }).toArray()
    const delivered = moves.filter(({ documentType }) => documentType === 'delivery')
    expect(new Set(delivered.map(({ isReversal }) => isReversal)).size).toBe(2)
  })
})
