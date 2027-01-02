import { beforeEach, describe, expect, it } from 'vitest'

import { isTaxCode } from '#kernel/tax-code.ts'
import type { Partner } from '#mock-api/generated/types.gen.ts'
import { zPartner, zPartnerPage, zProblem, zSession } from '#mock-api/generated/zod.gen.ts'
import { SAMPLE_PARTNERS } from '#mock-api/seed/sample-partners.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const NEW_PARTNER = {
  name: 'Tạp hóa Mới',
  kind: 'individual',
  roles: ['customer'],
  tax_code: null,
  phone: null,
  email: null,
  billing_address: '1 đường Mới',
  delivery_addresses: [],
  payment_terms_days: 0,
  credit_limit: 0,
}
const SUPPLIER = '/v1/partners/partner-1'
const CUSTOMER = '/v1/partners/partner-8'
const BOTH = '/v1/partners/partner-14'

let api: TestApi

beforeEach(async () => {
  api = await TestApi.start()
})

async function sendAs(user: string, request: string, body?: unknown): Promise<Response> {
  const [method = '', path = ''] = request.split(/ (.*)/)
  const token = zSession.parse(await (await api.signIn(`${user}@erp.example`)).json()).access_token
  return api.send(method, path, { token, body })
}

async function readPartner(response: Response): Promise<Partner> {
  return zPartner.parse(await response.json())
}

describe('reading partners', () => {
  it.each([
    { user: 'manager', query: '', total: 23 },
    { user: 'manager', query: 'q=pho xanh', total: 2 },
    { user: 'manager', query: 'q=028 0000 0003', total: 1 },
    { user: 'manager', query: 'role=supplier', total: 9 },
    { user: 'manager', query: 'status=inactive', total: 2 },
    { user: 'buyer', query: '', total: 9 },
    { user: 'sales', query: '', total: 16 },
    { user: 'sales', query: 'role=supplier', total: 2 },
  ])('shows $user $total partners for "$query"', async ({ user, query, total }) => {
    const response = await sendAs(user, `GET /v1/partners?${query}`)

    expect(zPartnerPage.parse(await response.json()).total).toBe(total)
  })

  it('hides partners from a role that deals with none', async () => {
    expect((await sendAs('warehouse.hcm', 'GET /v1/partners')).status).toBe(403)
    expect((await sendAs('sales', `GET ${SUPPLIER}`)).status).toBe(404)
  })

  it('has valid tax codes in the sample data', () => {
    const wrong = SAMPLE_PARTNERS.filter(({ kind, taxCode }) => taxCode && !isTaxCode(kind, taxCode))

    expect(wrong).toEqual([])
  })
})

describe('changing partners', () => {
  it('creates, changes, deactivates and deletes a partner', async () => {
    const response = await sendAs('sales', 'POST /v1/partners', NEW_PARTNER)
    expect(response.status).toBe(201)
    const created = await readPartner(response)
    expect(created).toMatchObject({ ...NEW_PARTNER, status: 'active', is_editable: true })

    const path = `/v1/partners/${created.id}`
    const changed = await readPartner(
      await sendAs('sales', `PATCH ${path}`, { phone: '028 0000 0099', status: 'inactive' }),
    )
    expect(changed).toEqual({ ...created, phone: '028 0000 0099', status: 'inactive' })

    expect((await sendAs('sales', `DELETE ${path}`)).status).toBe(204)
    expect((await sendAs('sales', `GET ${path}`)).status).toBe(404)
  })

  it.each([
    { kind: 'company', tax_code: null, code: 'required' },
    { kind: 'branch', tax_code: null, code: 'required' },
    { kind: 'company', tax_code: '0100233480', code: 'tax_code_invalid' },
    { kind: 'individual', tax_code: '0100233488', code: 'tax_code_invalid' },
    { kind: 'individual', tax_code: '099000000001', code: 'already_used' },
  ])('refuses $tax_code for a $kind: $code', async ({ code, ...fields }) => {
    const response = await sendAs('manager', 'POST /v1/partners', { ...NEW_PARTNER, ...fields })

    expect(response.status).toBe(400)
    expect(zProblem.parse(await response.json()).errors).toEqual([{ field: 'tax_code', code }])
  })

  it('checks the tax code again when only the kind changes', async () => {
    expect((await sendAs('manager', `PATCH ${CUSTOMER}`, { kind: 'individual' })).status).toBe(400)
  })

  it('lets managers only give a customer credit', async () => {
    const terms = { payment_terms_days: 15, credit_limit: 50_000_000 }
    const refusals = [
      await sendAs('sales', 'POST /v1/partners', { ...NEW_PARTNER, payment_terms_days: 15 }),
      await sendAs('sales', 'POST /v1/partners', { ...NEW_PARTNER, credit_limit: null }),
      await sendAs('sales', `PATCH ${CUSTOMER}`, terms),
      await sendAs('accountant', `PATCH ${CUSTOMER}`, { credit_limit: 1 }),
    ]

    expect(refusals.map(({ status }) => status)).toEqual([403, 403, 403, 403])
    expect(await readPartner(await sendAs('manager', `PATCH ${CUSTOMER}`, terms))).toMatchObject(terms)
  })

  it('lets a buyer agree payment terms with a supplier, who has no credit limit', async () => {
    const changes = { payment_terms_days: 60, credit_limit: 5 }

    expect(await readPartner(await sendAs('buyer', `PATCH ${SUPPLIER}`, changes))).toMatchObject({
      payment_terms_days: 60,
      credit_limit: null,
    })
  })

  it('needs the permission of every role', async () => {
    expect((await readPartner(await sendAs('sales', `GET ${BOTH}`))).is_editable).toBe(false)
    const refusals = [
      await sendAs('sales', `PATCH ${BOTH}`, { name: 'Khác' }),
      await sendAs('sales', `PATCH ${BOTH}`, { roles: ['customer'] }),
      await sendAs('sales', `PATCH ${CUSTOMER}`, { roles: ['customer', 'supplier'] }),
      await sendAs('sales', 'POST /v1/partners', { ...NEW_PARTNER, roles: ['supplier'] }),
      await sendAs('buyer', `DELETE ${BOTH}`),
    ]
    expect(refusals.map(({ status }) => status)).toEqual([403, 403, 403, 403, 403])

    expect((await sendAs('manager', `PATCH ${BOTH}`, { name: 'Khác' })).status).toBe(200)
  })
})
