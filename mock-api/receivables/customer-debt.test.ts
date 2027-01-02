import 'fake-indexeddb/auto'

import { beforeEach, describe, expect, it } from 'vitest'

import { Database } from '#mock-api/database.ts'
import { loadCustomerDebt, sumPaid, toDebt } from '#mock-api/receivables/customer-debt.ts'
import { SampleCalendar } from '#mock-api/seed/sample-calendar.ts'
import { seedDatabase } from '#mock-api/seed/seed-database.ts'

const TODAY = '2027-03-10'

let database: Database

beforeEach(async () => {
  database = new Database(crypto.randomUUID())
  await seedDatabase(database, { calendar: new SampleCalendar(TODAY), hasPastTrade: true })
})

describe('debts of weeks of trade', () => {
  it('are never paid more than they are', async () => {
    const paid = sumPaid(await database.payments.toArray())
    const debts = (await database.deliveries.toArray()).flatMap((delivery) => toDebt(delivery, paid) ?? [])

    expect(debts.length).toBeGreaterThan(0)
    expect(debts.filter(({ open, amount }) => open < 0 || amount <= 0)).toEqual([])
  })

  it('are overdue for late customers and for nobody else', async () => {
    const customers = (await database.partners.toArray()).filter(({ roles }) => roles.includes('customer'))
    const late = await Promise.all(
      customers.map(async ({ id }) => {
        const { openDebts } = await loadCustomerDebt(database, id)
        return openDebts.some(({ dueOn }) => dueOn < TODAY) ? [id] : []
      }),
    )

    expect(late.flat()).toEqual(['partner-11', 'partner-20'])
  })
})
