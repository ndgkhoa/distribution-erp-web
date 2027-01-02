import { beforeEach, describe, expect, it } from 'vitest'

import type { StockTransfer } from '#mock-api/generated/types.gen.ts'
import {
  zProblem,
  zSession,
  zStockTransfer,
  zStockTransferPage,
  zWarehouse,
} from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const PRODUCT_ID = 'product-du-001'
const REASON = 'Xe hỏng dọc đường'
const PLAN = {
  from_warehouse_id: 'wh-hcm',
  to_warehouse_id: 'wh-hn',
  note: null,
  lines: [{ product_id: PRODUCT_ID, quantity: 66 }],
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

async function transferFrom(response: Promise<Response>): Promise<StockTransfer> {
  return zStockTransfer.parse(await (await response).json())
}

async function codeFrom(response: Promise<Response>): Promise<string> {
  return zProblem.parse(await (await response).json()).code
}

async function plan(changes: Partial<typeof PLAN> = {}): Promise<StockTransfer> {
  return transferFrom(sendAs('warehouse.hcm', 'POST /v1/stock-transfers', { ...PLAN, ...changes }))
}

function sendStep(user: string, transfer: StockTransfer, name: string): Promise<Response> {
  const body = { version: transfer.version, reason: REASON }
  return sendAs(user, `POST /v1/stock-transfers/${transfer.id}/${name}`, body)
}

async function step(user: string, transfer: StockTransfer, name: string): Promise<StockTransfer> {
  return transferFrom(sendStep(user, transfer, name))
}

async function readStock(): Promise<Record<string, [number, number]>> {
  const balances = await api.database.stockBalances.where({ productId: PRODUCT_ID }).toArray()
  return Object.fromEntries(balances.map(({ warehouseId, onHand, value }) => [warehouseId, [onHand, value]]))
}

function totalOf(stock: Record<string, [number, number]>): [number, number] {
  return Object.values(stock).reduce(
    ([quantity, value], [onHand, worth]) => [quantity + onHand, value + worth],
    [0, 0],
  )
}

describe('/v1/stock-transfers', () => {
  it('moves goods through transit and never changes the company total', async () => {
    const before = await readStock()
    const sent = await step('warehouse.hcm', await plan(), 'dispatch')
    const moving = await readStock()
    const received = await step('warehouse.hn', sent, 'receive')
    const after = await readStock()

    expect([sent.status, received.status]).toEqual(['in_transit', 'received'])
    expect(moving['wh-transit']).toEqual([66, 66 * 3200])
    expect(after['wh-transit']).toEqual([0, 0])
    expect(after['wh-hn']?.[0]).toBe((before['wh-hn']?.[0] ?? 0) + 66)
    expect([totalOf(moving), totalOf(after)]).toEqual([totalOf(before), totalOf(before)])
  })

  it('lets each transfer carry its own cost through transit', async () => {
    const first = await step('warehouse.hcm', await plan(), 'dispatch')
    const balance = await api.database.stockBalances.get(['wh-hcm', PRODUCT_ID])
    if (balance) await api.database.stockBalances.put({ ...balance, value: balance.onHand * 5000 })
    const second = await step('warehouse.hcm', await plan(), 'dispatch')

    await step('warehouse.hn', second, 'receive')
    expect((await readStock())['wh-transit']).toEqual([66, 66 * 3200])
    await step('warehouse.hn', first, 'receive')
    expect((await readStock())['wh-transit']).toEqual([0, 0])
  })

  it('leaves dispatching to the source and receiving to the destination', async () => {
    const draft = await plan()
    expect(await codeFrom(sendStep('warehouse.hn', draft, 'dispatch'))).toBe('other_warehouse_must_act')

    const sent = await step('warehouse.hcm', draft, 'dispatch')
    expect(await codeFrom(sendStep('warehouse.hcm', sent, 'receive'))).toBe('other_warehouse_must_act')
    expect(sent.allowed_actions).toEqual([{ action: 'cancel', allowed: true }])
    const seenByReceiver = await transferFrom(sendAs('warehouse.hn', `GET /v1/stock-transfers/${sent.id}`))
    expect(seenByReceiver.allowed_actions).toEqual([{ action: 'receive', allowed: true }])
    expect(seenByReceiver.lines.some((line) => 'available' in line || 'value' in line)).toBe(false)
  })

  it('puts goods back when it is cancelled on the way, and not after receipt', async () => {
    const before = await readStock()
    const sent = await step('warehouse.hcm', await plan(), 'dispatch')
    expect((await step('warehouse.hcm', sent, 'cancel')).status).toBe('cancelled')
    const after = await readStock()
    expect(after['wh-hcm']).toEqual(before['wh-hcm'])

    const received = await step(
      'warehouse.hn',
      await step('warehouse.hcm', await plan(), 'dispatch'),
      'receive',
    )
    expect(await codeFrom(sendStep('warehouse.hcm', received, 'cancel'))).toBe('invalid_state')
  })

  it('sends nothing when one line is short', async () => {
    const draft = await plan({
      lines: [
        { product_id: PRODUCT_ID, quantity: 1 },
        { product_id: 'product-du-003', quantity: 9_000_000 },
      ],
    })
    const before = await readStock()

    expect(await codeFrom(sendStep('warehouse.hcm', draft, 'dispatch'))).toBe('insufficient_stock')
    expect(await readStock()).toEqual(before)
  })

  it('replaces the plan of a draft and tells what changed', async () => {
    const draft = await plan()
    const lines = [{ product_id: 'product-du-003', quantity: 5 }]
    const path = `PATCH /v1/stock-transfers/${draft.id}`
    const edited = await transferFrom(sendAs('warehouse.hcm', path, { ...PLAN, lines, version: 1 }))

    expect(edited.lines).toMatchObject([{ quantity: 5 }])
    expect(edited.history.at(-1)?.changes).toEqual([
      { field: 'DU-001', from: '66', to: null },
      { field: 'DU-003', from: null, to: '5' },
    ])
    expect(await codeFrom(sendAs('warehouse.hcm', path, { ...PLAN, version: 1 }))).toBe('version_conflict')
  })

  it('tells when the destination and the note change', async () => {
    const draft = await plan()
    const created = await sendAs('admin', 'POST /v1/warehouses', { code: 'DN', name: 'Kho Đà Nẵng' })
    const { id } = zWarehouse.parse(await created.json())
    const body = { ...PLAN, to_warehouse_id: id, note: 'Giao sớm', version: 1 }
    const edited = await transferFrom(sendAs('warehouse.hcm', `PATCH /v1/stock-transfers/${draft.id}`, body))

    expect(edited.history.at(-1)?.changes).toEqual([
      { field: 'to_warehouse', from: draft.to_warehouse.name, to: 'Kho Đà Nẵng' },
      { field: 'note', from: null, to: 'Giao sớm' },
    ])
  })

  it.each([
    { changes: { to_warehouse_id: 'wh-hcm' }, code: 'validation_failed' },
    { changes: { from_warehouse_id: 'wh-hn', to_warehouse_id: 'wh-hcm' }, code: 'not_found' },
    { changes: { to_warehouse_id: 'wh-transit' }, code: 'validation_failed' },
    { changes: { lines: [] }, code: 'validation_failed' },
    { changes: { lines: [...PLAN.lines, ...PLAN.lines] }, code: 'product_repeated' },
  ])('refuses $changes', async ({ changes, code }) => {
    expect(await codeFrom(sendAs('warehouse.hcm', 'POST /v1/stock-transfers', { ...PLAN, ...changes }))).toBe(
      code,
    )
  })

  it('is listed for both warehouses and closed to others', async () => {
    const page = zStockTransferPage.parse(
      await (await sendAs('warehouse.hn', 'GET /v1/stock-transfers?status=in_transit')).json(),
    )

    expect(page.items.map(({ number }) => number)).toEqual(['TF-2026-00002'])
    expect(await codeFrom(sendAs('sales', 'GET /v1/stock-transfers'))).toBe('forbidden')
  })
})
