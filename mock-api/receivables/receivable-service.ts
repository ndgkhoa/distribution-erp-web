import type { z } from 'zod'

import type { Clock } from '#kernel/clock.ts'
import { DomainError } from '#kernel/domain-error.ts'
import type { DateRange } from '#kernel/local-date.ts'
import { toLocalDate } from '#kernel/local-date.ts'
import { toSearchText } from '#kernel/search-text.ts'
import type { Database } from '#mock-api/database.ts'
import type { CustomerLedger, CustomerReceivable, ReceivablePage } from '#mock-api/generated/types.gen.ts'
import type { zListReceivablesQuery } from '#mock-api/generated/zod.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { loadCustomerDebt } from '#mock-api/receivables/customer-debt.ts'
import { loadLedgerChanges, toStatement } from '#mock-api/receivables/customer-ledger.ts'
import { addReceivables, ageDebts } from '#mock-api/receivables/debt-aging.ts'

type ReceivableQuery = z.output<typeof zListReceivablesQuery>

export class ReceivableService {
  private readonly database: Database
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
  }

  async list(actor: Actor, { q = '', age, page, page_size }: ReceivableQuery): Promise<ReceivablePage> {
    actor.requirePermission('payment.read')
    const matches = (await this.loadReceivables())
      .filter((receivable) => !age || receivable[age] > 0)
      .filter(({ name }) => toSearchText(name).includes(toSearchText(q)))
      .toSorted(compareOverdue)
    const start = (page - 1) * page_size
    return {
      items: matches.slice(start, start + page_size),
      total: matches.length,
      totals: addReceivables(matches),
    }
  }

  async getLedger(actor: Actor, customerId: string, range: DateRange): Promise<CustomerLedger> {
    actor.requirePermission('payment.read')
    const customer = await this.database.partners.get(customerId)
    if (!customer?.roles.includes('customer')) throw new DomainError('not_found')
    return {
      customer: { id: customerId, name: customer.name },
      ...toStatement(await loadLedgerChanges(this.database, customerId), range),
    }
  }

  private async loadReceivables(): Promise<CustomerReceivable[]> {
    const today = toLocalDate(this.clock())
    const partners = await this.database.partners.toArray()
    const receivables = await Promise.all(
      partners.map(async ({ id, name }) => ({
        id,
        name,
        ...ageDebts(await loadCustomerDebt(this.database, id), today),
      })),
    )
    return receivables.filter(({ owed, prepaid }) => owed > 0 || prepaid > 0)
  }
}

function compareOverdue(first: CustomerReceivable, second: CustomerReceivable): number {
  return (
    second.overdue - first.overdue || second.owed - first.owed || first.name.localeCompare(second.name, 'vi')
  )
}
