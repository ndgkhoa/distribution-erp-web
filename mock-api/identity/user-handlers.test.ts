import { beforeEach, describe, expect, it } from 'vitest'

import type { User } from '#mock-api/generated/types.gen.ts'
import { zMe, zProblem, zSession, zUser, zUserPage } from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

let api: TestApi
let adminToken: string

beforeEach(async () => {
  api = await TestApi.start()
  adminToken = await signIn('admin@erp.example')
})

async function signIn(email: string): Promise<string> {
  return zSession.parse(await (await api.signIn(email)).json()).access_token
}

async function list(query: string): Promise<{ items: User[]; total: number }> {
  const response = await api.send('GET', `/v1/users?${query}`, { token: adminToken })
  return zUserPage.parse(await response.json())
}

async function update(id: string, body: unknown, token = adminToken): Promise<Response> {
  return api.send('PATCH', `/v1/users/${id}`, { token, body })
}

async function codeOf(response: Response): Promise<string> {
  return zProblem.parse(await response.json()).code
}

describe('GET /v1/users', () => {
  it.each([
    { query: 'q=do van', emails: ['warehouse.hn@erp.example'] },
    { query: 'q=MANAGER2', emails: ['manager2@erp.example'] },
    {
      query: 'role=warehouse&sort=-email',
      emails: ['warehouse.hn@erp.example', 'warehouse.hcm@erp.example'],
    },
    { query: 'status=locked', emails: [] },
  ])('finds the users for $query', async ({ query, emails }) => {
    const { items, total } = await list(query)

    expect(items.map(({ email }) => email)).toEqual(emails)
    expect(total).toBe(emails.length)
  })

  it('gives one page and the total', async () => {
    const pages = await Promise.all([1, 2, 3].map((page) => list(`sort=email&page_size=3&page=${page}`)))

    expect(pages.map(({ items }) => items.length)).toEqual([3, 3, 1])
    expect(new Set(pages.flatMap(({ items }) => items.map(({ id }) => id))).size).toBe(7)
    expect(pages.map(({ total }) => total)).toEqual([7, 7, 7])
  })

  it.each(['page=0', 'page=x', 'page_size=101', 'sort=password', 'role=owner'])(
    'refuses %s',
    async (query) => {
      const response = await api.send('GET', `/v1/users?${query}`, { token: adminToken })

      expect(response.status).toBe(400)
      expect(await codeOf(response)).toBe('validation_failed')
    },
  )

  it('refuses a user who may not manage users', async () => {
    const response = await api.send('GET', '/v1/users', { token: await signIn('manager@erp.example') })

    expect(response.status).toBe(403)
  })
})

describe('PATCH /v1/users/{id}', () => {
  it('applies a new role on the next request of that user', async () => {
    const token = await signIn('sales@erp.example')

    const response = await update('user-sales', { role: 'warehouse', warehouse_ids: ['wh-hn', 'wh-hn'] })

    expect(zUser.parse(await response.json()).warehouses.map(({ code }) => code)).toEqual(['HN'])
    const me = zMe.parse(await (await api.send('GET', '/v1/me', { token })).json())
    expect(me.permissions).toContain('stock.receive')
    expect(me.permissions).not.toContain('sale.create')
  })

  it('drops the warehouses when the new role is not limited to them', async () => {
    const response = await update('user-hn', { role: 'buyer' })

    expect(zUser.parse(await response.json()).warehouses).toEqual([])
  })

  it('locks a user out at once and lets them back in', async () => {
    const token = await signIn('sales@erp.example')

    await update('user-sales', { status: 'locked' })
    expect((await api.send('GET', '/v1/me', { token })).status).toBe(401)
    expect(await codeOf(await api.signIn('sales@erp.example'))).toBe('account_locked')

    await update('user-sales', { status: 'active' })
    expect((await api.signIn('sales@erp.example')).status).toBe(201)
  })

  it.each([
    { id: 'user-admin', body: { status: 'locked' }, status: 422, code: 'self_change_forbidden' },
    { id: 'user-admin', body: { role: 'manager' }, status: 422, code: 'self_change_forbidden' },
    { id: 'user-sales', body: { role: 'warehouse' }, status: 422, code: 'warehouse_required' },
    { id: 'user-hn', body: { warehouse_ids: ['wh-transit'] }, status: 422, code: 'unknown_warehouse' },
    { id: 'nobody', body: { status: 'locked' }, status: 404, code: 'not_found' },
  ])('answers $code for $id and $body', async ({ id, body, status, code }) => {
    const response = await update(id, body)

    expect(response.status).toBe(status)
    expect(await codeOf(response)).toBe(code)
  })

  it('refuses a user who may not manage users', async () => {
    const response = await update('user-admin', { status: 'locked' }, await signIn('sales@erp.example'))

    expect(response.status).toBe(403)
  })
})
