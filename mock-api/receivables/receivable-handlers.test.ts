import { beforeEach, describe, expect, it } from 'vitest'

import type { CustomerLedger, ReceivablePage } from '#mock-api/generated/types.gen.ts'
import {
  zCustomerLedger,
  zOpenDebts,
  zProblem,
  zReceivablePage,
  zSession,
} from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const CUSTOMER = 'partner-8'
const DEBT = 716_558
const PAID = 300_000
const DAY_SECONDS = 86_400
const REASON = { version: 1, reason: 'Nhập nhầm' }

let api: TestApi

beforeEach(async () => {
  api = await TestApi.start()
})

async function sendAs(user: string, request: string, body?: unknown): Promise<Response> {
  const [method = '', path = ''] = request.split(/ (.*)/)
  const token = zSession.parse(await (await api.signIn(`${user}@erp.example`)).json()).access_token
  return api.send(method, path, { token, body, idempotencyKey: crypto.randomUUID() })
}

async function list(query = ''): Promise<ReceivablePage> {
  return zReceivablePage.parse(await (await sendAs('accountant', `GET /v1/receivables?${query}`)).json())
}

async function readLedger(query = ''): Promise<CustomerLedger> {
  const response = await sendAs('accountant', `GET /v1/customers/${CUSTOMER}/ledger?${query}`)
  return zCustomerLedger.parse(await response.json())
}

async function readBalance(): Promise<number> {
  const response = await sendAs('accountant', `GET /v1/customers/${CUSTOMER}/open-debts`)
  const { items, prepaid } = zOpenDebts.parse(await response.json())
  return items.reduce((sum, { open }) => sum + open, 0) - prepaid
}

describe('GET /v1/receivables', () => {
  it('moves a debt to an older column as days pass', async () => {
    const open = DEBT - PAID
    expect((await list()).items).toMatchObject([{ id: CUSTOMER, owed: open, not_due: open, overdue: 0 }])
    expect((await list('age=overdue')).total).toBe(0)
    api.advanceSeconds(DAY_SECONDS * 60)

    expect((await list('age=overdue')).items).toMatchObject([
      { id: CUSTOMER, overdue: open, days_1_30: open },
    ])
    expect((await list('age=over_90')).total).toBe(0)
    expect((await list('q=minh tam')).totals.owed).toBe(0)
  })

  it('is hidden from sales staff', async () => {
    for (const path of ['/v1/receivables', `/v1/customers/${CUSTOMER}/ledger`]) {
      expect(zProblem.parse(await (await sendAs('sales', `GET ${path}`)).json()).code).toBe('forbidden')
    }
  })

  it('exports the same rows', async () => {
    const text = await (await sendAs('accountant', 'GET /v1/receivables/export')).text()

    expect(text.trim().split('\r\n')).toHaveLength(2)
  })
})

describe('GET /v1/customers/{id}/ledger', () => {
  it('ends with what the customer owes, whatever is cancelled', async () => {
    expect((await readLedger()).closing).toBe(DEBT - PAID)
    await sendAs('manager', 'POST /v1/payments/pm-2026-00001/cancel', REASON)
    expect((await readLedger()).closing).toBe(await readBalance())
    api.advanceSeconds(60)
    await sendAs('manager', 'POST /v1/deliveries/do-2026-00001/cancel', { ...REASON, version: 3 })
    const { entries, closing } = await readLedger()

    expect(entries.map(({ kind, balance }) => [kind, balance])).toEqual([
      ['delivery', DEBT],
      ['payment', DEBT - PAID],
      ['payment_cancelled', DEBT],
      ['delivery_cancelled', 0],
    ])
    expect(closing).toBe(await readBalance())
  })

  it('has a negative balance for money paid in advance', async () => {
    await sendAs('manager', 'POST /v1/deliveries/do-2026-00001/cancel', { ...REASON, version: 3 })

    expect((await readLedger()).closing).toBe(-PAID)
    expect(await readBalance()).toBe(-PAID)
  })

  it('opens a period with the balance of the days before', async () => {
    expect(await readLedger('from=2026-12-31&to=2026-12-31')).toMatchObject({
      opening: DEBT,
      increase: 0,
      decrease: PAID,
      closing: DEBT - PAID,
    })
    expect(await readLedger('to=2026-12-30')).toMatchObject({ opening: 0, closing: DEBT })
  })

  it('exports the entries between both balances', async () => {
    const text = await (await sendAs('accountant', `GET /v1/customers/${CUSTOMER}/ledger/export`)).text()
    const lines = text.trim().split('\r\n')

    expect(lines).toHaveLength(5)
    expect(lines[1]).toBe(',,Số dư đầu kỳ,,,0')
    expect(lines.at(-1)).toBe(`,,Số dư cuối kỳ,${DEBT},${PAID},${DEBT - PAID}`)
  })

  it('does not exist for a supplier', async () => {
    expect((await sendAs('accountant', 'GET /v1/customers/partner-1/ledger')).status).toBe(404)
  })
})
