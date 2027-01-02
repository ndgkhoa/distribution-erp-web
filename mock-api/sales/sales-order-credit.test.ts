import { beforeEach, describe, expect, it } from 'vitest'

import type { Partner, SalesOrder } from '#mock-api/generated/types.gen.ts'
import {
  zDelivery,
  zPartner,
  zProblem,
  zSalesOrder,
  zSalesOrderPage,
  zSession,
} from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const CUSTOMER_ID = 'partner-10'
const CARTON_TOTAL = 243_600
const DAY_SECONDS = 86_400

let api: TestApi

beforeEach(async () => {
  api = await TestApi.start()
})

async function sendAs(user: string, request: string, body?: unknown): Promise<Response> {
  const [method = '', path = ''] = request.split(/ (.*)/)
  const token = zSession.parse(await (await api.signIn(`${user}@erp.example`)).json()).access_token
  return api.send(method, path, { token, body, idempotencyKey: crypto.randomUUID() })
}

async function setTerms(changes: Partial<Partner>): Promise<void> {
  zPartner.parse(await (await sendAs('manager', `PATCH /v1/partners/${CUSTOMER_ID}`, changes)).json())
}

async function write(cartons: number): Promise<SalesOrder> {
  const line = { product_id: 'product-gv-004', unit_id: 'unit-carton', discount_percent: 0 }
  const body = {
    customer_id: CUSTOMER_ID,
    warehouse_id: 'wh-hcm',
    delivery_address: '12 Lê Lợi, Quận 1',
    expected_on: null,
    note: null,
    lines: [{ ...line, quantity: cartons }],
  }
  return zSalesOrder.parse(await (await sendAs('sales', 'POST /v1/sales-orders', body)).json())
}

function send(user: string, order: SalesOrder, step: string): Promise<Response> {
  const body = { version: order.version, reason: 'Khách hẹn trả thứ Sáu' }
  return sendAs(user, `POST /v1/sales-orders/${order.id}/${step}`, body)
}

async function take(user: string, order: SalesOrder, step: string): Promise<SalesOrder> {
  return zSalesOrder.parse(await (await send(user, order, step)).json())
}

async function read(user: string, { id }: SalesOrder): Promise<SalesOrder> {
  return zSalesOrder.parse(await (await sendAs(user, `GET /v1/sales-orders/${id}`)).json())
}

async function listActions(user: string, order: SalesOrder): Promise<string[]> {
  return (await read(user, order)).allowed_actions.map(({ action }) => action)
}

async function listHeld(): Promise<string[]> {
  const response = await sendAs('manager', 'GET /v1/sales-orders?hold=credit')
  return zSalesOrderPage.parse(await response.json()).items.map(({ id }) => id)
}

async function refusalOf(response: Promise<Response>): Promise<string> {
  return zProblem.parse(await (await response).json()).code
}

async function deliver(order: SalesOrder, quantity: number): Promise<void> {
  const body = {
    order_id: order.id,
    recipient: null,
    note: null,
    lines: [{ product_id: 'product-gv-004', quantity }],
  }
  const created = await sendAs('warehouse.hcm', 'POST /v1/deliveries', body)
  const { id, version } = zDelivery.parse(await created.json())
  expect((await sendAs('warehouse.hcm', `POST /v1/deliveries/${id}/post`, { version })).status).toBe(200)
}

describe('credit of a customer', () => {
  it('counts confirmed orders, and keeps the same sum while they are delivered', async () => {
    await setTerms({ credit_limit: CARTON_TOTAL * 3 })
    const order = await take('sales', await write(2), 'confirm')
    const next = await write(2)
    await deliver(order, 40)
    const seen = await read('sales', next)

    expect(seen.credit).toEqual({
      limit: CARTON_TOTAL * 3,
      owed: CARTON_TOTAL,
      overdue: 0,
      undelivered: CARTON_TOTAL,
      prepaid: 0,
      excess: CARTON_TOTAL,
    })
    expect(await refusalOf(send('sales', next, 'confirm'))).toBe('credit_limit_exceeded')
    expect((await take('sales', await write(1), 'confirm')).status).toBe('confirmed')
  })

  it('is given back when an order is closed', async () => {
    await setTerms({ credit_limit: CARTON_TOTAL })
    const order = await take('sales', await write(1), 'confirm')
    const next = await write(1)
    expect(await refusalOf(send('sales', next, 'confirm'))).toBe('credit_limit_exceeded')
    await take('sales', order, 'close')

    expect((await take('sales', next, 'confirm')).status).toBe('confirmed')
  })

  it('asks for payment in advance when the limit is 0', async () => {
    await setTerms({ credit_limit: 0 })
    const order = await write(1)
    const payment = {
      customer_id: CUSTOMER_ID,
      method: 'cash',
      amount: CARTON_TOTAL,
      payer: null,
      bank_reference: null,
      note: null,
      allocations: [],
    }
    expect(await refusalOf(send('sales', order, 'confirm'))).toBe('credit_limit_exceeded')
    expect((await sendAs('accountant', 'POST /v1/payments', payment)).status).toBe(201)

    expect((await take('sales', order, 'confirm')).status).toBe('confirmed')
  })

  it('stops with an overdue debt, from the day after it was due', async () => {
    await setTerms({ credit_limit: null, payment_terms_days: 1 })
    await deliver(await take('sales', await write(1), 'confirm'), 40)
    const order = await write(1)
    api.advanceSeconds(DAY_SECONDS)
    expect((await read('sales', order)).credit?.overdue).toBe(0)
    api.advanceSeconds(DAY_SECONDS)

    expect((await read('sales', order)).credit?.overdue).toBe(CARTON_TOTAL)
    expect(await refusalOf(send('sales', order, 'confirm'))).toBe('debts_overdue')
  })

  it('is passed by a manager only, with a reason that stays in the history', async () => {
    await setTerms({ credit_limit: 0 })
    const order = await write(1)

    expect(await listActions('sales', order)).toEqual(['edit', 'confirm', 'cancel'])
    expect(await listActions('manager', order)).toEqual(['edit', 'confirm', 'approve_credit', 'cancel'])
    expect(await listHeld()).toEqual([order.id])
    expect(await refusalOf(send('sales', order, 'approve-credit'))).toBe('forbidden')
    expect(await refusalOf(send('manager', order, 'confirm'))).toBe('credit_limit_exceeded')
    const approved = await take('manager', order, 'approve-credit')
    expect(approved.status).toBe('confirmed')
    expect(await listHeld()).toEqual([])
    expect(approved.credit).toBeUndefined()
    expect(approved.history.at(-1)).toMatchObject({
      action: 'approve_credit',
      reason: 'Khách hẹn trả thứ Sáu',
      actor: { id: 'user-manager' },
    })
  })

  it('does not pass what the warehouse lacks', async () => {
    await setTerms({ credit_limit: 0 })
    const order = await write(9999)
    expect(await listHeld()).toEqual([])

    expect(await listActions('manager', order)).not.toContain('approve_credit')
    expect(await refusalOf(send('manager', order, 'approve-credit'))).toBe('insufficient_stock')
  })

  it('is hidden from warehouse staff', async () => {
    expect((await read('warehouse.hcm', await write(1))).credit).toBeUndefined()
  })

  it('hides which orders wait for credit from someone who may not see debts', async () => {
    const response = await sendAs('warehouse.hcm', 'GET /v1/sales-orders?hold=credit')

    expect(response.status).toBe(403)
  })
})
