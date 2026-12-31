import type { Database } from '#mock-api/database.ts'
import { sumOpenByPlace } from '#mock-api/documents/order-lines.ts'

export async function loadIncoming(database: Database): Promise<Map<string, number>> {
  const orders = await database.purchaseOrders.toArray()
  return sumOpenByPlace(orders.filter(({ status }) => status === 'approved'))
}
