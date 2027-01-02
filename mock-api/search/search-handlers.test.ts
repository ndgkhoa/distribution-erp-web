import { beforeEach, describe, expect, it } from 'vitest'

import type { SearchHit } from '#mock-api/generated/types.gen.ts'
import { zProblem, zSearchResponse, zSession } from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const DETAILS = {
  product: '/v1/products',
  partner: '/v1/partners',
  purchase_order: '/v1/purchase-orders',
  goods_receipt: '/v1/goods-receipts',
  sales_order: '/v1/sales-orders',
  delivery: '/v1/deliveries',
  payment: '/v1/payments',
  stock_transfer: '/v1/stock-transfers',
  stock_count: '/v1/stock-counts',
} as const
const USERS = ['admin', 'manager', 'accountant', 'buyer', 'sales', 'warehouse.hcm', 'warehouse.hn']

let api: TestApi

async function signIn(user: string): Promise<string> {
  return zSession.parse(await (await api.signIn(`${user}@erp.example`)).json()).access_token
}

async function search(token: string, q: string): Promise<SearchHit[]> {
  const response = await api.send('GET', `/v1/search?q=${encodeURIComponent(q)}`, { token })
  return zSearchResponse.parse(await response.json())
}

beforeEach(async () => {
  api = await TestApi.start()
})

describe('GET /v1/search', () => {
  it('finds products without case and Vietnamese marks', async () => {
    const hits = await search(await signIn('sales'), 'nuoc cam')

    expect(hits).toContainEqual({
      kind: 'product',
      id: 'product-du-005',
      title: expect.stringContaining('Nước cam'),
      detail: 'DU-005',
    })
  })

  it('finds a document by its number', async () => {
    const hits = await search(await signIn('manager'), 'so-2026-00001')

    expect(hits.map(({ kind, id }) => ({ kind, id }))).toContainEqual({
      kind: 'sales_order',
      id: 'so-2026-00001',
    })
  })

  it('has at most five of each kind', async () => {
    const hits = await search(await signIn('admin'), '00')

    expect(hits.filter(({ kind }) => kind === 'product').length).toBeLessThanOrEqual(5)
  })

  it.each(USERS)('gives %s only what they can open', async (user) => {
    const token = await signIn(user)
    const found = await Promise.all(['2026', 'cong ty', 'kho', 'sua'].map((q) => search(token, q)))
    const hits = found.flat()
    const answers = await Promise.all(
      hits.map(({ kind, id }) => api.send('GET', `${DETAILS[kind]}/${id}`, { token })),
    )

    expect(hits.length).toBeGreaterThan(0)
    expect(answers.filter(({ status }) => status !== 200)).toEqual([])
  })

  it('hides suppliers from sales staff and purchases with them', async () => {
    const token = await signIn('sales')
    const kinds = new Set((await search(token, '2026')).map(({ kind }) => kind))

    expect(kinds.has('sales_order')).toBe(true)
    expect(kinds.has('purchase_order')).toBe(false)
    expect(kinds.has('goods_receipt')).toBe(false)
    expect(kinds.has('stock_count')).toBe(false)
  })

  it('refuses a single letter', async () => {
    const response = await api.send('GET', '/v1/search?q=a', { token: await signIn('sales') })

    expect(response.status).toBe(400)
    expect(zProblem.parse(await response.json()).code).toBe('validation_failed')
  })
})
