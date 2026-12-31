import type { Database } from '#mock-api/database.ts'
import { sumOpenByPlace } from '#mock-api/documents/order-lines.ts'

export async function loadReserved(database: Database): Promise<Map<string, number>> {
  const orders = await database.salesOrders.toArray()
  return sumOpenByPlace(orders.filter(({ status }) => status === 'confirmed'))
}

export async function loadAvailable(database: Database): Promise<Map<string, number>> {
  const reserved = await loadReserved(database)
  const balances = await database.stockBalances.toArray()
  return new Map(
    balances.map(({ warehouseId, productId, onHand }) => {
      const place = `${warehouseId}/${productId}`
      return [place, onHand - (reserved.get(place) ?? 0)]
    }),
  )
}
