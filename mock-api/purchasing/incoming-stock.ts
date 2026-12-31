import type { Database } from '#mock-api/database.ts'
import { openQty } from '#mock-api/purchasing/purchase-order-lines.ts'

export async function loadIncoming(database: Database): Promise<Map<string, number>> {
  const incoming = new Map<string, number>()
  const orders = await database.purchaseOrders.toArray()
  for (const { warehouseId, lines } of orders.filter(({ status }) => status === 'approved')) {
    for (const line of lines) {
      const place = `${warehouseId}/${line.productId}`
      incoming.set(place, (incoming.get(place) ?? 0) + openQty(line))
    }
  }
  return incoming
}
