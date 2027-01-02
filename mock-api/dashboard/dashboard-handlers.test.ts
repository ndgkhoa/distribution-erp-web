import 'fake-indexeddb/auto'

import { beforeEach, describe, expect, it } from 'vitest'

import { Database } from '#mock-api/database.ts'
import type { Dashboard, DeliveryPage, WorkItem } from '#mock-api/generated/types.gen.ts'
import {
  zDashboard,
  zDelivery,
  zDeliveryPage,
  zListWorkItemsResponse,
  zProblem,
  zSession,
  zStockPage,
} from '#mock-api/generated/zod.gen.ts'
import { SampleCalendar } from '#mock-api/seed/sample-calendar.ts'
import { seedDatabase } from '#mock-api/seed/seed-database.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const DAY = '2026-12-30'
const LISTS = {
  purchase_orders_to_approve: '/v1/purchase-orders?status=pending_approval',
  stock_counts_to_approve: '/v1/stock-counts?status=pending_approval',
  sales_orders_to_approve_credit: '/v1/sales-orders?hold=credit',
  purchase_orders_to_submit: '/v1/purchase-orders?status=draft',
  products_to_buy: '/v1/stock?level=low',
  purchase_orders_to_receive: '/v1/purchase-orders?status=approved',
  receipts_to_post: '/v1/goods-receipts?status=draft',
  sales_orders_to_confirm: '/v1/sales-orders?status=draft',
  sales_orders_to_deliver: '/v1/sales-orders?status=confirmed',
  deliveries_to_post: '/v1/deliveries?status=draft',
  customers_to_remind: '/v1/receivables?age=overdue',
} as const

let api: TestApi

async function sendAs(user: string, request: string, body?: unknown): Promise<Response> {
  const [method = '', path = ''] = request.split(/ (.*)/)
  const { access_token: token } = zSession.parse(await (await api.signIn(`${user}@erp.example`)).json())
  return api.send(method, path, { token, body, idempotencyKey: crypto.randomUUID() })
}

async function readDashboard(from: string, to: string): Promise<Dashboard> {
  return zDashboard.parse(await (await sendAs('manager', `GET /v1/dashboard?from=${from}&to=${to}`)).json())
}

async function readDeliveries(from: string, to: string): Promise<DeliveryPage> {
  const path = `/v1/deliveries?from=${from}&to=${to}`
  return zDeliveryPage.parse(await (await sendAs('manager', `GET ${path}`)).json())
}

async function readWork(user: string): Promise<WorkItem[]> {
  return zListWorkItemsResponse.parse(await (await sendAs(user, 'GET /v1/work-items')).json())
}

beforeEach(async () => {
  api = await TestApi.start()
})

describe('GET /v1/dashboard', () => {
  it('has the totals of the lists its figures open', async () => {
    const { period, stock_value, receivables } = await readDashboard('2026-12-01', '2026-12-31')
    const deliveries = await readDeliveries('2026-12-01', '2026-12-31')
    const stock = zStockPage.parse(await (await sendAs('manager', 'GET /v1/stock')).json())

    expect(period).toEqual({ revenue: 663_480, gross_profit: 663_480 - 516_000 })
    expect(deliveries).toMatchObject({ revenue: 663_480, cost: 516_000 })
    expect(stock_value).toBe(stock.value)
    expect(receivables).toMatchObject({ owed: 416_558, overdue: 0 })
  })

  it('has every day of the period and compares with the days before', async () => {
    const { days, previous, top_products } = await readDashboard(DAY, '2026-12-31')
    const later = await readDashboard('2026-12-31', '2027-01-01')

    expect(days.map(({ date, revenue }) => [date, revenue])).toEqual([
      [DAY, 663_480],
      ['2026-12-31', 0],
    ])
    expect(previous.revenue).toBe(0)
    expect(later.previous.revenue).toBe(663_480)
    expect(top_products).toMatchObject([{ product: { sku: 'GD-001' }, quantity: 24, revenue: 663_480 }])
  })

  it('takes a cancelled delivery off the day it was cancelled, not the day it was posted', async () => {
    const path = 'POST /v1/deliveries/do-2026-00001/cancel'
    await sendAs('manager', path, { version: 3, reason: 'Khách không nhận' })

    const today = await readDashboard('2027-01-04', '2027-01-04')
    expect((await readDashboard(DAY, DAY)).period.revenue).toBe(663_480)
    expect(today.period).toEqual({ revenue: -663_480, gross_profit: 516_000 - 663_480 })
    expect(today.top_products).toEqual([])
    expect((await readDashboard(DAY, '2027-01-04')).period).toEqual({ revenue: 0, gross_profit: 0 })
    expect(await readDeliveries(DAY, DAY)).toMatchObject({ total: 1, revenue: 663_480 })
    expect(await readDeliveries('2027-01-04', '2027-01-04')).toMatchObject({
      total: 1,
      revenue: -663_480,
      cost: -516_000,
    })
  })

  it('earns exactly the order when it is delivered in uneven parts', async () => {
    const order = { id: 'so-2026-00001', number: 'SO-2026-00001' }
    for (const quantity of [7, 11, 18]) {
      const lines = [{ product_id: 'product-gd-001', quantity }]
      const body = { order_id: order.id, recipient: null, note: null, lines }
      const response = await sendAs('warehouse.hcm', 'POST /v1/deliveries', body)
      const { id } = zDelivery.parse(await response.json())
      await sendAs('warehouse.hcm', `POST /v1/deliveries/${id}/post`, { version: 1 })
    }

    expect((await readDashboard(DAY, '2027-01-04')).period.revenue).toBe(1_658_700)
  })

  it.each([
    { user: 'sales', query: `from=${DAY}&to=${DAY}`, code: 'forbidden' },
    { user: 'manager', query: `from=${DAY}&to=2026-12-01`, code: 'validation_failed' },
    { user: 'manager', query: `from=2020-01-01&to=${DAY}`, code: 'validation_failed' },
    { user: 'manager', query: '', code: 'validation_failed' },
  ])('answers $code to $user for "$query"', async ({ user, query, code }) => {
    const response = await sendAs(user, `GET /v1/dashboard?${query}`)

    expect(zProblem.parse(await response.json()).code).toBe(code)
  })
})

describe('GET /v1/work-items', () => {
  it.each(['admin', 'manager', 'accountant', 'buyer', 'warehouse.hcm', 'warehouse.hn', 'sales'])(
    'counts for %s what the lists show',
    async (user) => {
      const items = await readWork(user)

      expect(items.length).toBeGreaterThan(0)
      for (const { kind, count } of items) {
        const { total } = await (await sendAs(user, `GET ${LISTS[kind]}`)).json()
        expect({ kind, count }).toEqual({ kind, count: total })
      }
    },
  )

  it('names only the work a role may do', async () => {
    expect((await readWork('sales')).map(({ kind }) => kind)).toEqual(['sales_orders_to_confirm'])
    expect((await readWork('buyer')).map(({ kind }) => kind)).toEqual([
      'purchase_orders_to_submit',
      'products_to_buy',
    ])
  })
})

describe('sample trade', () => {
  it('fills the weeks before today and leaves stock as it was', async () => {
    const database = new Database(crypto.randomUUID())
    await seedDatabase(database, { calendar: new SampleCalendar('2027-03-10'), hasPastTrade: true })
    const fixed = await api.database.stockBalances.toArray()
    const deliveries = await database.deliveries.toArray()
    const dates = deliveries.flatMap(({ postedAt }) => postedAt ?? []).toSorted()

    expect(await database.stockBalances.toArray()).toEqual(expect.arrayContaining(fixed))
    expect(deliveries.length).toBeGreaterThan(40)
    expect(dates[0]?.slice(0, 10)).toBe('2027-01-11')
    expect(dates.at(-1)?.slice(0, 10)).toBe('2027-03-09')
    expect(deliveries.every(({ number }) => number.startsWith('DO-2027-'))).toBe(true)
  })
})
