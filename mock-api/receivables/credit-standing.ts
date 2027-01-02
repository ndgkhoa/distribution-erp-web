import type { Database } from '#mock-api/database.ts'
import { loadCustomerDebt } from '#mock-api/receivables/customer-debt.ts'
import { SalesOrder } from '#mock-api/sales/sales-order.ts'

interface CreditFigures {
  readonly limit: number | null
  readonly owed: number
  readonly overdue: number
  readonly undelivered: number
  readonly prepaid: number
}

export type CreditProblem = 'debts_overdue' | 'credit_limit_exceeded'

export class CreditStanding {
  readonly figures: CreditFigures

  constructor(figures: CreditFigures) {
    this.figures = figures
  }

  static async load(database: Database, customerId: string, today: string): Promise<CreditStanding> {
    const customer = await database.partners.get(customerId)
    const { openDebts, prepaid } = await loadCustomerDebt(database, customerId)
    return new CreditStanding({
      limit: customer?.creditLimit ?? null,
      owed: sumOpen(openDebts),
      overdue: sumOpen(openDebts.filter(({ dueOn }) => dueOn < today)),
      undelivered: await sumUndelivered(database, customerId),
      prepaid,
    })
  }

  excessOf(orderTotal: number): number {
    const { limit, owed, undelivered, prepaid } = this.figures
    return limit === null ? 0 : Math.max(0, owed + undelivered + orderTotal - prepaid - limit)
  }

  findProblem(orderTotal: number): CreditProblem | undefined {
    if (this.figures.overdue > 0) return 'debts_overdue'
    return this.excessOf(orderTotal) > 0 ? 'credit_limit_exceeded' : undefined
  }
}

async function sumUndelivered(database: Database, customerId: string): Promise<number> {
  const orders = await database.salesOrders.where({ customerId }).toArray()
  const confirmed = orders.filter(({ status }) => status === 'confirmed')
  const ids = new Set(confirmed.map(({ id }) => id))
  const deliveries = await database.deliveries.where({ customerId }).toArray()
  const delivered = deliveries
    .filter(({ orderId, status }) => status === 'posted' && ids.has(orderId))
    .reduce((sum, { debt }) => sum + (debt?.amount ?? 0), 0)
  return confirmed.reduce((sum, order) => sum + SalesOrder.restore(order).totals.total.amount, -delivered)
}

function sumOpen(debts: readonly { readonly open: number }[]): number {
  return debts.reduce((sum, { open }) => sum + open, 0)
}
