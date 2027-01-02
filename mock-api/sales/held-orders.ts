import type { Database } from '#mock-api/database.ts'
import { loadAvailable } from '#mock-api/inventory/available-stock.ts'
import { CreditStanding } from '#mock-api/receivables/credit-standing.ts'
import type { SalesOrder } from '#mock-api/sales/sales-order.ts'
import { isHeldByCredit } from '#mock-api/sales/sales-order-policy.ts'

export async function findOrdersHeldByCredit(
  database: Database,
  orders: readonly SalesOrder[],
  today: string,
): Promise<SalesOrder[]> {
  const available = await loadAvailable(database)
  const drafts = orders.filter((order) => order.toProps().status === 'draft')
  const held = await Promise.all(
    drafts.map(async (order) => {
      const credit = await CreditStanding.load(database, order.toProps().customerId, today)
      return isHeldByCredit(order, { available, credit })
    }),
  )
  return drafts.filter((_, index) => held[index])
}
