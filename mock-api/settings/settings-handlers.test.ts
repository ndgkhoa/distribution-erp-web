import { beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  zMe,
  zProblem,
  zReferenceRecord,
  zSession,
  zVatCategory,
  zVatRate,
  zWarehouse,
} from '#mock-api/generated/zod.gen.ts'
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

async function send(method: string, path: string, body?: unknown): Promise<Response> {
  return api.send(method, path, { token: adminToken, body })
}

async function fieldErrorOf(response: Response): Promise<unknown> {
  return zProblem.parse(await response.json()).errors?.[0]
}

describe.each(['/v1/categories', '/v1/units'])('%s', (path) => {
  it('creates, renames and deactivates a record', async () => {
    const created = zReferenceRecord.parse(await (await send('POST', path, { name: ' Két ' })).json())
    await send('PATCH', `${path}/${created.id}`, { name: 'Két gỗ' })
    await send('PATCH', `${path}/${created.id}`, { is_active: false })

    const records = z.array(zReferenceRecord).parse(await (await send('GET', path)).json())
    expect(records.find(({ id }) => id === created.id)).toEqual({
      ...created,
      name: 'Két gỗ',
      is_active: false,
    })
  })

  it('refuses a name that differs only in case', async () => {
    await send('POST', path, { name: 'Két' })

    const response = await send('POST', path, { name: 'KÉT' })

    expect(response.status).toBe(400)
    expect(await fieldErrorOf(response)).toEqual({ field: 'name', code: 'already_used' })
    expect((await send('POST', path, { name: 'Kẹt' })).status).toBe(201)
  })
})

describe.each(['/v1/categories', '/v1/units', '/v1/warehouses'])('DELETE %s', (path) => {
  it('deletes a record that nothing uses, once', async () => {
    const response = await send('POST', path, { code: 'DN', name: 'Mới' })
    const { id } = zReferenceRecord.parse(await response.json())

    expect((await send('DELETE', `${path}/${id}`)).status).toBe(204)
    expect((await send('DELETE', `${path}/${id}`)).status).toBe(404)
  })
})

describe('records that products use', () => {
  it.each(['/v1/categories/category-drinks', '/v1/units/unit-bottle', '/v1/units/unit-carton'])(
    'keeps %s',
    async (path) => {
      const response = await send('DELETE', path)

      expect(zProblem.parse(await response.json()).code).toBe('record_in_use')
    },
  )
})

describe('/v1/warehouses', () => {
  it('keeps a warehouse that users work in', async () => {
    const response = await send('DELETE', '/v1/warehouses/wh-hcm')

    expect(response.status).toBe(422)
    expect(zProblem.parse(await response.json()).code).toBe('record_in_use')
    expect(await api.database.warehouses.get('wh-hcm-quarantine')).toBeDefined()
  })

  it('deletes the location for rejected goods with its warehouse', async () => {
    const created = await send('POST', '/v1/warehouses', { code: 'DN', name: 'Kho Đà Nẵng' })
    const { id } = zWarehouse.parse(await created.json())

    await send('DELETE', `/v1/warehouses/${id}`)

    expect(await api.database.warehouses.get({ code: 'DN-QC' })).toBeUndefined()
  })

  it('creates a warehouse with a location for rejected goods and opens it to the administrator', async () => {
    const response = await send('POST', '/v1/warehouses', { code: 'DN', name: 'Kho Đà Nẵng' })

    const warehouse = zWarehouse.parse(await response.json())
    const stored = await api.database.warehouses.get(warehouse.id)
    const quarantine = await api.database.warehouses.get(stored?.quarantineId ?? '')
    expect(quarantine).toMatchObject({ code: 'DN-QC', kind: 'quarantine' })
    const me = zMe.parse(await (await send('GET', '/v1/me')).json())
    expect(me.warehouses.map(({ code }) => code)).toEqual(['DN', 'HCM', 'HN'])
  })

  it('lists only the warehouses people work in', async () => {
    const warehouses = z.array(zWarehouse).parse(await (await send('GET', '/v1/warehouses')).json())

    expect(warehouses.map(({ code }) => code)).toEqual(['HCM', 'HN'])
  })

  it.each([
    { body: { code: 'HCM', name: 'Kho mới' }, error: { field: 'code', code: 'already_used' } },
    { body: { code: 'DN', name: 'kho bình tân' }, error: { field: 'name', code: 'already_used' } },
    { body: { code: 'đn', name: 'Kho mới' }, error: { field: 'code', code: 'invalid_format' } },
  ])('refuses $body', async ({ body, error }) => {
    expect(await fieldErrorOf(await send('POST', '/v1/warehouses', body))).toEqual(error)
  })

  it('does not find a location that is not a storage warehouse', async () => {
    expect((await send('PATCH', '/v1/warehouses/wh-transit', { is_active: false })).status).toBe(404)
  })
})

describe('VAT rates', () => {
  const standardRates = '/v1/vat-categories/vat-1-standard/rates'

  it('knows which rate applies today', async () => {
    const [standard] = z.array(zVatCategory).parse(await (await send('GET', '/v1/vat-categories')).json())

    expect(standard?.rates.map(({ percent, status }) => ({ percent, status }))).toEqual([
      { percent: 10, status: 'current' },
      { percent: 8, status: 'ended' },
    ])
  })

  it('takes a new rate once the current one has an end', async () => {
    const newRate = { percent: 8, valid_from: '2027-07-01', valid_to: null }
    expect(await fieldErrorOf(await send('POST', standardRates, newRate))).toEqual({
      field: 'valid_from',
      code: 'period_overlaps',
    })

    await send('PATCH', '/v1/vat-rates/rate-standard-2027', { valid_to: '2027-06-30' })
    const response = await send('POST', standardRates, newRate)

    expect(response.status).toBe(201)
    expect(zVatRate.parse(await response.json()).status).toBe('upcoming')
    const reopened = await send('PATCH', '/v1/vat-rates/rate-standard-2027', { valid_to: null })
    expect(await fieldErrorOf(reopened)).toEqual({ field: 'valid_to', code: 'period_overlaps' })
  })

  it.each([
    { valid_from: '2027-01-03', valid_to: null, error: { field: 'valid_from', code: 'in_the_past' } },
    { valid_from: '2027-02-02', valid_to: '2027-02-01', error: { field: 'valid_to', code: 'before_start' } },
  ])('refuses a period from $valid_from to $valid_to', async ({ error, ...period }) => {
    expect(await fieldErrorOf(await send('POST', standardRates, { percent: 8, ...period }))).toEqual(error)
  })

  it('keeps the past: an ended rate cannot change, a started one cannot be deleted', async () => {
    const ended = await send('PATCH', '/v1/vat-rates/rate-standard-reduced', { valid_to: '2027-12-31' })
    const started = await send('DELETE', '/v1/vat-rates/rate-standard-2027')

    expect(zProblem.parse(await ended.json()).code).toBe('rate_ended')
    expect(zProblem.parse(await started.json()).code).toBe('rate_started')
  })

  it('deletes a rate that has not started', async () => {
    await send('PATCH', '/v1/vat-rates/rate-standard-2027', { valid_to: '2027-06-30' })
    const created = await send('POST', standardRates, {
      percent: 8,
      valid_from: '2027-07-01',
      valid_to: null,
    })
    const { id } = zVatRate.parse(await created.json())

    expect((await send('DELETE', `/v1/vat-rates/${id}`)).status).toBe(204)
    expect((await send('DELETE', `/v1/vat-rates/${id}`)).status).toBe(404)
  })
})

const COMPANY = {
  company_name: 'Công ty TNHH Phân phối Mẫu',
  company_address: '12 Đường số 7, Phường Bình Tân, TP. Hồ Chí Minh',
  company_tax_code: '0319001287',
}

describe('/v1/settings', () => {
  it('keeps the new limits', async () => {
    const settings = { ...COMPANY, approval_threshold: 5_000_000, discount_limit_percent: 15 }

    await send('PUT', '/v1/settings', settings)

    expect(await (await send('GET', '/v1/settings')).json()).toEqual(settings)
  })

  it('refuses a wrong tax code of the company', async () => {
    const limits = { approval_threshold: 0, discount_limit_percent: 10 }
    const response = await send('PUT', '/v1/settings', {
      ...COMPANY,
      ...limits,
      company_tax_code: '0123456789',
    })

    expect(await fieldErrorOf(response)).toEqual({ field: 'company_tax_code', code: 'invalid' })
  })

  it('refuses a discount limit above 100 percent', async () => {
    const response = await send('PUT', '/v1/settings', {
      ...COMPANY,
      approval_threshold: 0,
      discount_limit_percent: 101,
    })

    expect(await fieldErrorOf(response)).toEqual({ field: 'discount_limit_percent', code: 'too_big' })
  })
})

describe('without settings.manage', () => {
  it.each([
    { method: 'POST', path: '/v1/units', body: { name: 'Két' } },
    { method: 'PATCH', path: '/v1/categories/category-food', body: { is_active: false } },
    { method: 'POST', path: '/v1/warehouses', body: { code: 'DN', name: 'Kho' } },
    { method: 'PATCH', path: '/v1/warehouses/wh-hcm', body: { is_active: false } },
    { method: 'DELETE', path: '/v1/units/unit-piece', body: undefined },
    { method: 'DELETE', path: '/v1/warehouses/wh-hcm', body: undefined },
    { method: 'PATCH', path: '/v1/vat-rates/rate-export', body: { valid_to: null } },
    { method: 'DELETE', path: '/v1/vat-rates/rate-export', body: undefined },
    {
      method: 'PUT',
      path: '/v1/settings',
      body: { ...COMPANY, approval_threshold: 0, discount_limit_percent: 0 },
    },
  ])('refuses $method $path', async ({ method, path, body }) => {
    const response = await api.send(method, path, { token: await signIn('manager@erp.example'), body })

    expect(response.status).toBe(403)
  })
})
