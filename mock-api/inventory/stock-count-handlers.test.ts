import { beforeEach, describe, expect, it } from 'vitest'

import type { StockCount } from '#mock-api/generated/types.gen.ts'
import {
  zProblem,
  zSession,
  zStockCount,
  zStockCountPage,
  zStockPage,
  zWarehouse,
} from '#mock-api/generated/zod.gen.ts'
import { StockLedger } from '#mock-api/inventory/stock-ledger.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const OPENING = { warehouse_id: 'wh-hcm', category_id: 'category-drinks', note: null }
const PENDING_ID = 'sc-2026-00004'
const PRODUCT_ID = 'product-du-001'
const REASON = 'Vỡ khi xếp hàng'

let api: TestApi

beforeEach(async () => {
  api = await TestApi.start()
})

async function sendAs(user: string, request: string, body?: unknown): Promise<Response> {
  return sendWithKey(user, request, { body, idempotencyKey: crypto.randomUUID() })
}

async function sendWithKey(
  user: string,
  request: string,
  options: { readonly body: unknown; readonly idempotencyKey: string },
): Promise<Response> {
  const [method = '', path = ''] = request.split(/ (.*)/)
  const token = zSession.parse(await (await api.signIn(`${user}@erp.example`)).json()).access_token
  return api.send(method, path, { token, ...options })
}

async function countFrom(response: Promise<Response>): Promise<StockCount> {
  return zStockCount.parse(await (await response).json())
}

async function codeFrom(response: Promise<Response>): Promise<string> {
  return zProblem.parse(await (await response).json()).code
}

async function step(user: string, count: StockCount, name: string): Promise<StockCount> {
  const body = { version: count.version, reason: REASON }
  return countFrom(sendAs(user, `POST /v1/stock-counts/${count.id}/${name}`, body))
}

async function enter(count: StockCount, counted: number): Promise<StockCount> {
  const lines = [{ product_id: PRODUCT_ID, counted, reason: REASON }]
  return countFrom(
    sendAs('warehouse.hcm', `PATCH /v1/stock-counts/${count.id}`, { version: count.version, lines }),
  )
}

async function submitCount(counted: number): Promise<StockCount> {
  const opened = await countFrom(sendAs('warehouse.hcm', 'POST /v1/stock-counts', OPENING))
  return step('warehouse.hcm', await enter(opened, counted), 'submit')
}

async function readOnHand(): Promise<number | undefined> {
  const query = `product_id=${PRODUCT_ID}&warehouse_id=wh-hcm`
  const page = zStockPage.parse(await (await sendAs('manager', `GET /v1/stock?${query}`)).json())
  return page.items[0]?.on_hand
}

describe('/v1/stock-counts', () => {
  it('posts the difference and keeps what moved after the count', async () => {
    const pending = await submitCount(1660)
    const other = { type: 'delivery' as const, id: 'other', number: 'DO-1', actorId: 'user-hcm' }
    await new StockLedger(api.database, () => new Date()).post(other, [
      { direction: 'out', warehouseId: 'wh-hcm', productId: PRODUCT_ID, quantity: 100 },
    ])
    const posted = await step('manager', pending, 'approve')

    expect(posted).toMatchObject({ status: 'posted', difference_count: 1, estimated_value: -19_200 })
    expect(posted.history.map(({ action }) => action)).toEqual(['open', 'enter', 'submit', 'approve'])
    expect(posted.history[1]?.changes).toEqual([
      { field: 'DU-001', from: null, to: '1660' },
      { field: 'DU-001', attribute: 'reason', from: null, to: REASON },
    ])
    expect(await readOnHand()).toBe(1666 - 100 - 6)
  })

  it('loses nothing when goods left before they were counted', async () => {
    const opened = await countFrom(sendAs('warehouse.hcm', 'POST /v1/stock-counts', OPENING))
    const other = { type: 'delivery' as const, id: 'other', number: 'DO-1', actorId: 'user-hcm' }
    await new StockLedger(api.database, () => new Date()).post(other, [
      { direction: 'out', warehouseId: 'wh-hcm', productId: PRODUCT_ID, quantity: 100 },
    ])
    const entered = await enter(opened, 1566)
    const pending = await step('warehouse.hcm', entered, 'submit')
    const posted = await step('manager', pending, 'approve')

    expect(posted).toMatchObject({ status: 'posted', difference_count: 0 })
    expect(await readOnHand()).toBe(1566)
  })

  it('posts once when the approval is repeated', async () => {
    const pending = await submitCount(1660)
    const path = `POST /v1/stock-counts/${pending.id}/approve`
    const body = { version: pending.version }

    const first = await countFrom(sendWithKey('manager', path, { body, idempotencyKey: 'key-1' }))
    const second = await countFrom(sendWithKey('manager', path, { body, idempotencyKey: 'key-1' }))

    expect(second).toEqual(first)
    expect(await readOnHand()).toBe(1660)
  })

  it('writes opposite movements when a posted count is cancelled', async () => {
    const posted = await step('manager', await submitCount(1660), 'approve')
    const path = `POST /v1/stock-counts/${posted.id}/cancel`
    const body = { version: posted.version, reason: REASON }

    expect(await codeFrom(sendAs('warehouse.hcm', path, body))).toBe('forbidden')
    expect((await countFrom(sendAs('manager', path, body))).status).toBe('cancelled')
    expect(await readOnHand()).toBe(1666)
  })

  it('changes no stock when it is sent back or cancelled before approval', async () => {
    const rejected = await step('manager', await submitCount(1660), 'reject')
    expect(rejected.status).toBe('draft')
    expect(rejected.history.at(-1)?.reason).toBe(REASON)

    expect((await step('warehouse.hcm', rejected, 'cancel')).status).toBe('cancelled')
    expect(await readOnHand()).toBe(1666)
  })

  it('tells what the user may do', async () => {
    const pending = await submitCount(1660)
    const path = `GET /v1/stock-counts/${pending.id}`

    expect((await countFrom(sendAs('manager', path))).allowed_actions).toEqual([
      { action: 'approve', allowed: true },
      { action: 'reject', allowed: true },
    ])
    expect(pending.allowed_actions).toEqual([{ action: 'cancel', allowed: true }])
  })

  it('refuses the approval of an administrator who counted', async () => {
    const opened = await countFrom(sendAs('admin', 'POST /v1/stock-counts', OPENING))
    const pending = await step('admin', await enter(opened, 1660), 'submit')
    const path = `POST /v1/stock-counts/${pending.id}/approve`

    expect(pending.allowed_actions).toContainEqual({
      action: 'approve',
      allowed: false,
      reason: 'self_approval_forbidden',
    })
    expect(await codeFrom(sendAs('admin', path, { version: pending.version }))).toBe(
      'self_approval_forbidden',
    )
  })

  it('refuses a second open count of the same products', async () => {
    await sendAs('warehouse.hcm', 'POST /v1/stock-counts', OPENING)

    expect(await codeFrom(sendAs('admin', 'POST /v1/stock-counts', { ...OPENING, category_id: null }))).toBe(
      'count_already_open',
    )
  })

  it('refuses a stale version', async () => {
    const opened = await countFrom(sendAs('warehouse.hcm', 'POST /v1/stock-counts', OPENING))
    await enter(opened, 1660)
    const response = await sendAs('warehouse.hcm', `POST /v1/stock-counts/${opened.id}/submit`, {
      version: opened.version,
    })

    expect(response.status).toBe(409)
    expect(zProblem.parse(await response.json()).code).toBe('version_conflict')
  })

  it('needs an idempotency key', async () => {
    expect(
      await codeFrom(
        sendWithKey('warehouse.hcm', 'POST /v1/stock-counts', { body: OPENING, idempotencyKey: '' }),
      ),
    ).toBe('idempotency_key_missing')
  })

  it('hides counts of other warehouses, and costs', async () => {
    const page = zStockCountPage.parse(await (await sendAs('warehouse.hcm', 'GET /v1/stock-counts')).json())
    const own = await countFrom(sendAs('warehouse.hn', `GET /v1/stock-counts/${PENDING_ID}`))

    expect(page.items.map(({ number }) => number)).toEqual(['SC-2026-00003', 'SC-2026-00001'])
    expect(await codeFrom(sendAs('warehouse.hcm', `GET /v1/stock-counts/${PENDING_ID}`))).toBe('not_found')
    expect(JSON.stringify(own)).not.toContain('estimated_value')
    expect(
      await codeFrom(sendAs('warehouse.hcm', 'POST /v1/stock-counts', { ...OPENING, warehouse_id: 'wh-hn' })),
    ).toBe('not_found')
  })

  it.each(['buyer', 'sales'])('is closed to %s', async (user) => {
    expect(await codeFrom(sendAs(user, 'GET /v1/stock-counts'))).toBe('forbidden')
    expect(await codeFrom(sendAs(user, 'POST /v1/stock-counts', OPENING))).toBe('forbidden')
  })

  it('keeps an empty warehouse in use while a count is open there', async () => {
    const created = await sendAs('admin', 'POST /v1/warehouses', { code: 'DN', name: 'Kho Đà Nẵng' })
    const { id } = zWarehouse.parse(await created.json())
    const opened = await countFrom(sendAs('admin', 'POST /v1/stock-counts', { ...OPENING, warehouse_id: id }))
    const path = `PATCH /v1/warehouses/${id}`

    expect(await codeFrom(sendAs('admin', path, { is_active: false }))).toBe('warehouse_has_open_documents')
    await step('admin', opened, 'cancel')
    expect((await sendAs('admin', path, { is_active: false })).status).toBe(200)
  })
})
