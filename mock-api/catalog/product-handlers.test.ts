import { beforeEach, describe, expect, it } from 'vitest'

import { zProblem, zProduct, zProductImage, zProductPage, zSession } from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const NEW_PRODUCT = {
  sku: 'DU-100',
  barcode: null,
  name: 'Nước dừa 330 ml',
  category_id: 'category-drinks',
  base_unit_id: 'unit-can',
  conversions: [{ unit_id: 'unit-carton', factor: 24 }],
  vat_category_id: 'vat-1-standard',
  sale_price: 12_000,
  purchase_price: 9000,
  reorder_point: 48,
  image_id: null,
}
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).buffer
const TWO_MEGABYTES = 2 * 1024 * 1024

let api: TestApi
let managerToken: string

beforeEach(async () => {
  api = await TestApi.start()
  managerToken = await signIn('manager@erp.example')
})

async function signIn(email: string): Promise<string> {
  return zSession.parse(await (await api.signIn(email)).json()).access_token
}

async function send(method: string, path: string, body?: unknown): Promise<Response> {
  return api.send(method, path, { token: managerToken, body })
}

async function fieldErrorsOf(response: Response): Promise<unknown> {
  return zProblem.parse(await response.json()).errors
}

describe('GET /v1/products', () => {
  it.each([
    { query: 'q=sua tuoi', total: 3 },
    { query: 'q=du-00', total: 8 },
    { query: 'q=2000000000015', total: 1 },
    { query: 'category_id=category-dairy', total: 5 },
    { query: 'status=stopped', total: 1 },
    { query: 'category_id=category-dairy&status=stopped', total: 0 },
  ])('finds $total for $query', async ({ query, total }) => {
    const page = zProductPage.parse(await (await send('GET', `/v1/products?${query}`)).json())

    expect(page.total).toBe(total)
  })

  it('sorts by price and pages', async () => {
    const response = await send('GET', '/v1/products?sort=-sale_price&page=2&page_size=2')

    const { items } = zProductPage.parse(await response.json())
    expect(items.map(({ sale_price }) => sale_price)).toEqual([112_000, 65_000])
  })

  it.each([
    { email: 'sales@erp.example', isShown: false },
    { email: 'warehouse.hcm@erp.example', isShown: false },
    { email: 'buyer@erp.example', isShown: true },
  ])('shows the purchase price to $email: $isShown', async ({ email, isShown }) => {
    const token = await signIn(email)

    const list = zProductPage.parse(await (await api.send('GET', '/v1/products', { token })).json())
    const one = zProduct.parse(await (await api.send('GET', '/v1/products/product-du-001', { token })).json())

    expect([...list.items, one].every((product) => 'purchase_price' in product)).toBe(isShown)
    expect([...list.items, one].some((product) => 'purchase_price' in product)).toBe(isShown)
  })
})

describe('writing products', () => {
  it('creates, changes, stops and deletes a product', async () => {
    const response = await send('POST', '/v1/products', NEW_PRODUCT)
    expect(response.status).toBe(201)
    const created = zProduct.parse(await response.json())
    expect(created).toMatchObject({ category: { name: 'Đồ uống' }, status: 'selling', image: null })

    const path = `/v1/products/${created.id}`
    await send('PATCH', path, { sale_price: 12_500 })
    const stopped = zProduct.parse(await (await send('PATCH', path, { status: 'stopped' })).json())
    expect(stopped).toEqual({ ...created, sale_price: 12_500, status: 'stopped' })

    expect((await send('DELETE', path)).status).toBe(204)
    expect((await send('GET', path)).status).toBe(404)
  })

  it.each([
    { change: { sku: 'DU-001' }, error: { field: 'sku', code: 'already_used' } },
    { change: { sku: 'du 1' }, error: { field: 'sku', code: 'invalid_format' } },
    { change: { barcode: '2000000000015' }, error: { field: 'barcode', code: 'already_used' } },
    { change: { category_id: 'missing' }, error: { field: 'category_id', code: 'not_available' } },
    { change: { vat_category_id: 'missing' }, error: { field: 'vat_category_id', code: 'not_available' } },
    { change: { image_id: 'missing' }, error: { field: 'image_id', code: 'not_available' } },
    {
      change: { conversions: [{ unit_id: 'unit-can', factor: 6 }] },
      error: { field: 'conversions', code: 'unit_repeated' },
    },
    { change: { sale_price: -1 }, error: { field: 'sale_price', code: 'too_small' } },
  ])('refuses $change', async ({ change, error }) => {
    const response = await send('POST', '/v1/products', { ...NEW_PRODUCT, ...change })

    expect(response.status).toBe(400)
    expect(await fieldErrorsOf(response)).toEqual([error])
  })

  it('keeps a category taken out of use, but does not give it to another product', async () => {
    await api.database.categories.update('category-drinks', { isActive: false })

    const kept = await send('PATCH', '/v1/products/product-du-001', { name: 'Nước suối' })
    const refused = await send('POST', '/v1/products', NEW_PRODUCT)

    expect(kept.status).toBe(200)
    expect(await fieldErrorsOf(refused)).toEqual([{ field: 'category_id', code: 'not_available' }])
  })

  it.each([
    { method: 'POST', path: '/v1/products', body: NEW_PRODUCT },
    { method: 'PATCH', path: '/v1/products/product-du-001', body: { status: 'stopped' } },
    { method: 'DELETE', path: '/v1/products/product-du-001', body: undefined },
    { method: 'POST', path: '/v1/product-images', body: PNG },
  ])('refuses $method $path without product.write', async ({ method, path, body }) => {
    const token = await signIn('buyer@erp.example')

    expect((await api.send(method, path, { token, body })).status).toBe(403)
  })
})

describe('product images', () => {
  it('serves an uploaded image, without a token, in the format of its content', async () => {
    const image = zProductImage.parse(await (await send('POST', '/v1/product-images', PNG)).json())
    const product = await send('POST', '/v1/products', { ...NEW_PRODUCT, image_id: image.id })
    expect(zProduct.parse(await product.json()).image).toEqual(image)

    const served = await api.send('GET', image.url)

    expect(served.headers.get('Content-Type')).toBe('image/png')
    expect(await served.arrayBuffer()).toEqual(PNG)
  })

  it.each([
    {
      name: 'a script in an SVG',
      content: new TextEncoder().encode('<svg><script/></svg>').slice().buffer,
      code: 'image_format_unsupported',
    },
    { name: 'more than 2 MB', content: new ArrayBuffer(TWO_MEGABYTES + 1), code: 'image_too_large' },
  ])('refuses $name', async ({ content, code }) => {
    const response = await send('POST', '/v1/product-images', content)

    expect(response.status).toBe(422)
    expect(zProblem.parse(await response.json()).code).toBe(code)
  })
})
