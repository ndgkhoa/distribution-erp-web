import { beforeEach, describe, expect, it } from 'vitest'

import type { Delivery, OpenDebts, Payment, PaymentRequest } from '#mock-api/generated/types.gen.ts'
import {
  zDelivery,
  zOpenDebts,
  zPayment,
  zPaymentPage,
  zProblem,
  zSalesOrder,
  zSession,
} from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const CUSTOMER = 'partner-20'
const SALT = 'product-gv-004'
const SUGAR = 'product-gv-005'
const REASON = { reason: 'Nhập nhầm khách hàng' }

let api: TestApi
let orderId: string

async function sendAs(user: string, request: string, body?: unknown): Promise<Response> {
  const session = await (await api.signIn(`${user}@erp.example`)).json()
  const [method = '', path = ''] = request.split(/ (.*)/)
  const token = zSession.parse(session).access_token
  return api.send(method, path, { token, body, idempotencyKey: crypto.randomUUID() })
}

async function codeFrom(response: Promise<Response>): Promise<string> {
  return zProblem.parse(await (await response).json()).code
}

async function paymentFrom(response: Promise<Response>): Promise<Payment> {
  return zPayment.parse(await (await response).json())
}

async function readDebts(): Promise<OpenDebts> {
  const response = await sendAs('accountant', `GET /v1/customers/${CUSTOMER}/open-debts`)
  return zOpenDebts.parse(await response.json())
}

async function readPayment(id: string): Promise<Payment> {
  return paymentFrom(sendAs('accountant', `GET /v1/payments/${id}`))
}

function pay(amount: number, content: Partial<PaymentRequest> = {}): Promise<Response> {
  return sendAs('accountant', 'POST /v1/payments', {
    customer_id: CUSTOMER,
    method: 'transfer',
    amount,
    payer: null,
    bank_reference: 'FT27004',
    note: null,
    ...content,
  })
}

async function deliver(productId: string, quantity: number): Promise<Delivery> {
  const draft = zDelivery.parse(
    await (
      await sendAs('warehouse.hcm', 'POST /v1/deliveries', {
        order_id: orderId,
        recipient: null,
        note: null,
        lines: [{ product_id: productId, quantity }],
      })
    ).json(),
  )
  const posted = await sendAs('warehouse.hcm', `POST /v1/deliveries/${draft.id}/post`, { version: 1 })
  expect(posted.status).toBe(200)
  return zDelivery.parse(await (await sendAs('manager', `GET /v1/deliveries/${draft.id}`)).json())
}

function cancelDelivery({ id, version }: Delivery): Promise<Response> {
  return sendAs('manager', `POST /v1/deliveries/${id}/cancel`, { version, reason: 'Khách đóng cửa' })
}

beforeEach(async () => {
  api = await TestApi.start()
  const draft = zSalesOrder.parse(
    await (
      await sendAs('sales', 'POST /v1/sales-orders', {
        customer_id: CUSTOMER,
        warehouse_id: 'wh-hcm',
        delivery_address: '12 Lê Lợi, Quận 1',
        expected_on: null,
        note: null,
        lines: [SALT, SUGAR].map((product_id) => ({
          product_id,
          unit_id: 'unit-carton',
          quantity: 1,
          discount_percent: 3.33,
        })),
      })
    ).json(),
  )
  orderId = draft.id
  await sendAs('sales', `POST /v1/sales-orders/${orderId}/confirm`, { version: 1 })
})

describe('debts', () => {
  it('arise with a posted delivery, VAT included, due after the payment terms', async () => {
    const delivery = await deliver(SALT, 1)

    const { items } = await readDebts()

    expect(items).toMatchObject([
      { delivery: { id: delivery.id, name: delivery.number }, due_on: '2027-01-11', paid: 0 },
    ])
    expect(items[0]?.amount).toBeGreaterThan(delivery.lines[0]?.revenue ?? 0)
  })

  it('of every part of an order add up to its total', async () => {
    const order = zSalesOrder.parse(await (await sendAs('manager', `GET /v1/sales-orders/${orderId}`)).json())
    for (const { product, quantity, open } of order.lines) {
      expect(quantity).toBeGreaterThan(0)
      await deliver(product.id, 1)
      await deliver(product.id, open - 1)
    }

    const { items } = await readDebts()

    expect(items).toHaveLength(4)
    expect(items.reduce((sum, { amount }) => sum + amount, 0)).toBe(order.totals.total)
  })

  it('are shown to sales staff, and hidden from warehouse staff and buyers', async () => {
    const delivery = await deliver(SALT, 1)
    const path = `GET /v1/customers/${CUSTOMER}/open-debts`
    const seen = await (await sendAs('warehouse.hcm', `GET /v1/deliveries/${delivery.id}`)).json()

    expect((await sendAs('sales', path)).status).toBe(200)
    expect((await sendAs('warehouse.hcm', path)).status).toBe(403)
    expect((await sendAs('buyer', path)).status).toBe(403)
    expect(zDelivery.parse(seen).debt).toBeUndefined()
    expect(delivery.debt?.paid).toBe(0)
  })

  it('exist for customers only', async () => {
    expect(await codeFrom(sendAs('accountant', 'GET /v1/customers/partner-1/open-debts'))).toBe('not_found')
  })
})

describe('/v1/payments', () => {
  it('pays what falls due first and keeps the rest as a prepayment', async () => {
    const first = await deliver(SALT, 1)
    api.advanceSeconds(86_400)
    const second = await deliver(SUGAR, 1)
    const [firstDebt = 0, secondDebt = 0] = (await readDebts()).items.map(({ open }) => open)

    const partial = await paymentFrom(pay(firstDebt + 1))
    const rest = await paymentFrom(pay(secondDebt + 500))

    expect(partial.allocations.map(({ delivery, amount }) => [delivery.id, amount])).toEqual([
      [first.id, firstDebt],
      [second.id, 1],
    ])
    expect(rest.prepaid).toBe(501)
    expect(await readDebts()).toEqual({ items: [], prepaid: 501 })
  })

  it('pays the deliveries the accountant chooses', async () => {
    await deliver(SALT, 1)
    const second = await deliver(SUGAR, 1)
    const allocations = [{ delivery_id: second.id, amount: 1000 }]

    const payment = await paymentFrom(pay(5000, { allocations }))

    expect(payment).toMatchObject({ prepaid: 4000, allocations: [{ amount: 1000 }] })
    expect(payment.number).toMatch(/^PM-2027-\d{5}$/)
  })

  it('writes nothing when a delivery would get more than is owed', async () => {
    const delivery = await deliver(SALT, 1)
    const allocations = [{ delivery_id: delivery.id, amount: 900_000_000 }]
    const before = await api.database.payments.count()

    expect(await codeFrom(pay(900_000_000, { allocations }))).toBe('over_allocation')
    expect(await api.database.payments.count()).toBe(before)
  })

  it('uses a prepayment for the next delivery', async () => {
    const { id } = await paymentFrom(pay(1000))

    const delivery = await deliver(SALT, 1)

    expect(delivery.debt?.paid).toBe(1000)
    expect(await readPayment(id)).toMatchObject({
      prepaid: 0,
      history: [{ action: 'create' }, { action: 'use_credit', actor: { id: 'user-hcm' } }],
    })
  })

  it('becomes a prepayment when its delivery is cancelled', async () => {
    const delivery = await deliver(SALT, 1)
    const { id } = await paymentFrom(pay(1000))

    expect((await cancelDelivery(delivery)).status).toBe(200)

    expect(await readDebts()).toEqual({ items: [], prepaid: 1000 })
    expect(await readPayment(id)).toMatchObject({
      allocations: [],
      history: [{ action: 'create' }, { action: 'release_credit' }],
    })
  })

  it('can be split again, and says what changed', async () => {
    const delivery = await deliver(SALT, 1)
    const { id, version } = await paymentFrom(pay(1000))
    const allocations = [{ delivery_id: delivery.id, amount: 400 }]

    const changed = await paymentFrom(
      sendAs('accountant', `POST /v1/payments/${id}/reallocate`, { version, allocations }),
    )

    expect(changed.prepaid).toBe(600)
    expect(changed.history[1]?.changes).toEqual([
      { field: delivery.number, attribute: 'amount', from: '1000', to: '400' },
    ])
    const stale = sendAs('accountant', `POST /v1/payments/${id}/reallocate`, { version, allocations })
    expect(await codeFrom(stale)).toBe('version_conflict')
  })

  it('is cancelled by a manager only, and the debt comes back', async () => {
    await deliver(SALT, 1)
    const before = await readDebts()
    const { id, version, allowed_actions } = await paymentFrom(pay(1000))
    const step = `POST /v1/payments/${id}/cancel`

    expect(allowed_actions.map(({ action }) => action)).toEqual(['reallocate'])
    expect(await codeFrom(sendAs('accountant', step, { version, ...REASON }))).toBe('forbidden')
    const cancelled = await paymentFrom(sendAs('manager', step, { version, ...REASON }))

    expect(cancelled).toMatchObject({
      status: 'cancelled',
      prepaid: 0,
      history: [{ action: 'create' }, REASON],
    })
    expect(await readDebts()).toEqual(before)
  })

  it('is recorded once for one key', async () => {
    const session = await (await api.signIn('accountant@erp.example')).json()
    const token = zSession.parse(session).access_token
    const body = { customer_id: CUSTOMER, method: 'cash', amount: 1000, payer: 'Lan', note: null }
    const request = { token, body: { ...body, bank_reference: null }, idempotencyKey: 'same-key' }

    const answers = [
      await api.send('POST', '/v1/payments', request),
      await api.send('POST', '/v1/payments', request),
    ]

    const [first, second] = await Promise.all(answers.map((answer) => answer.json()))
    expect(zPayment.parse(first).id).toBe(zPayment.parse(second).id)
  })

  it.each(['manager', 'sales', 'buyer', 'warehouse.hcm'])('is not recorded by %s', async (user) => {
    const body = { customer_id: CUSTOMER, method: 'cash', amount: 1, payer: null, bank_reference: null }

    expect(await codeFrom(sendAs(user, 'POST /v1/payments', { ...body, note: null }))).toBe('forbidden')
  })

  it('needs a customer and an amount', async () => {
    expect(await codeFrom(pay(1000, { customer_id: 'partner-1' }))).toBe('validation_failed')
    expect(await codeFrom(pay(0))).toBe('validation_failed')
  })

  it('lists what matches and adds up what was not cancelled', async () => {
    const { id, version } = await paymentFrom(pay(1000))
    await pay(700)
    await sendAs('manager', `POST /v1/payments/${id}/cancel`, { version, ...REASON })

    const response = await sendAs('accountant', `GET /v1/payments?customer_id=${CUSTOMER}`)

    expect(zPaymentPage.parse(await response.json())).toMatchObject({ total: 2, amount: 700 })
  })

  it('is exported with the columns of the list', async () => {
    const response = await sendAs('accountant', 'GET /v1/payments/export')

    expect(await response.text()).toContain('PM-2026-00001')
    expect((await sendAs('sales', 'GET /v1/payments/export')).status).toBe(403)
  })
})
