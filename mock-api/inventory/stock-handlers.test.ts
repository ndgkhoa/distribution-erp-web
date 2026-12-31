import { beforeEach, describe, expect, it } from 'vitest'

import type { StockMovementPage, StockPage } from '#mock-api/generated/types.gen.ts'
import { zProblem, zSession, zStockMovementPage, zStockPage } from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

let api: TestApi

beforeEach(async () => {
  api = await TestApi.start()
})

async function sendAs(user: string, request: string, body?: unknown): Promise<Response> {
  const [method = '', path = ''] = request.split(/ (.*)/)
  const token = zSession.parse(await (await api.signIn(`${user}@erp.example`)).json()).access_token
  return api.send(method, path, { token, body })
}

async function readStock(user: string, query: string): Promise<StockPage> {
  return zStockPage.parse(await (await sendAs(user, `GET /v1/stock?${query}`)).json())
}

async function readMovements(user: string, query: string): Promise<StockMovementPage> {
  return zStockMovementPage.parse(await (await sendAs(user, `GET /v1/stock-movements?${query}`)).json())
}

describe('GET /v1/stock', () => {
  it('has a line for every product on sale in every warehouse', async () => {
    const stopped = await readStock('manager', 'q=DU-008')
    const { items } = await readStock('manager', 'page_size=100')

    expect(items.filter(({ warehouse }) => !warehouse.id.endsWith('quarantine'))).toHaveLength(
      70 + stopped.total,
    )
    expect(stopped.items.every(({ on_hand, is_low }) => on_hand > 0 && !is_low)).toBe(true)
  })

  it('derives the figures from the ledger', async () => {
    const { items } = await readStock('manager', 'product_id=product-du-001&warehouse_id=wh-hcm')

    expect(items).toMatchObject([
      { on_hand: 1666, reserved: 0, available: 1666, projected: 1666, average_cost: 3200, value: 5_331_200 },
    ])
  })

  it('finds low and missing stock', async () => {
    const low = await readStock('manager', 'level=low&page_size=100')
    const out = await readStock('manager', 'level=out&page_size=100')

    expect(low.items.every(({ projected, product }) => projected <= product.reorder_point)).toBe(true)
    expect(out.items.every(({ on_hand }) => on_hand === 0)).toBe(true)
    expect(low.total).toBeGreaterThan(out.total)
    expect(out.total).toBeGreaterThan(0)
  })

  it('sorts by quantity', async () => {
    const { items } = await readStock('manager', 'sort=-on_hand&page_size=100')
    const quantities = items.map(({ on_hand }) => on_hand)

    expect(quantities).toEqual(quantities.toSorted((a, b) => b - a))
  })

  it('shows warehouse staff their own warehouse, without costs', async () => {
    const { items } = await readStock('warehouse.hn', 'page_size=100')

    expect(new Set(items.map(({ warehouse }) => warehouse.id))).toEqual(new Set(['wh-hn']))
    expect(items.some((line) => 'average_cost' in line || 'value' in line)).toBe(false)
  })
})

describe('GET /v1/stock-movements', () => {
  it('lists the latest first, with the quantity left', async () => {
    const { items } = await readMovements('manager', 'q=DU-001&warehouse_id=wh-hcm')

    expect(items).toMatchObject([
      { quantity: -14, on_hand_after: 1666, value: -44_800, document_number: 'SC-2026-00003' },
      { quantity: 1680, on_hand_after: 1680, document_type: 'stock_count' },
    ])
  })

  it.each([
    { query: 'from=2026-12-15&to=2026-12-15', total: 3 },
    { query: 'from=2026-12-15&to=2026-12-14', total: 0 },
    { query: 'q=sc-2026-00003', total: 3 },
    { query: 'document_type=delivery', total: 0 },
  ])('finds $total for $query', async ({ query, total }) => {
    expect((await readMovements('manager', query)).total).toBe(total)
  })

  it('hides other warehouses and values from warehouse staff', async () => {
    const { items } = await readMovements('warehouse.hn', 'page_size=100')

    expect(new Set(items.map(({ warehouse }) => warehouse.id))).toEqual(new Set(['wh-hn']))
    expect(items.some((movement) => 'value' in movement)).toBe(false)
  })
})

describe('records with stock', () => {
  it('keeps a product and its base unit', async () => {
    const deletion = await sendAs('manager', 'DELETE /v1/products/product-du-001')
    const change = await sendAs('manager', 'PATCH /v1/products/product-du-001', { base_unit_id: 'unit-can' })

    expect(zProblem.parse(await deletion.json()).code).toBe('record_in_use')
    expect(zProblem.parse(await change.json()).errors).toEqual([
      { field: 'base_unit_id', code: 'unit_in_use' },
    ])
  })

  it('keeps a warehouse that holds stock in use', async () => {
    const response = await sendAs('admin', 'PATCH /v1/warehouses/wh-hn', { is_active: false })

    expect(zProblem.parse(await response.json()).code).toBe('warehouse_holds_stock')
  })
})
