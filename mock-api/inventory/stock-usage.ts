import type { Database } from '#mock-api/database.ts'
import { StockCountRepository } from '#mock-api/inventory/stock-count-repository.ts'

export async function hasStockMovements(
  database: Database,
  place: { readonly productId: string } | { readonly warehouseId: string },
): Promise<boolean> {
  return (await database.stockMovements.where(place).count()) > 0
}

export async function holdsStock(database: Database, warehouseId: string): Promise<boolean> {
  const { quarantineId } = (await database.warehouses.get(warehouseId)) ?? {}
  const balances = await database.stockBalances.toArray()
  return balances.some(
    (balance) => balance.onHand > 0 && [warehouseId, quarantineId].includes(balance.warehouseId),
  )
}

export async function hasOpenDocuments(database: Database, warehouseId: string): Promise<boolean> {
  return (await new StockCountRepository(database).listOpenIn(warehouseId)).length > 0
}

export async function isNamedInStock(database: Database, productId: string): Promise<boolean> {
  if (await hasStockMovements(database, { productId })) return true
  const counts = await database.stockCounts.toArray()
  return counts.some(({ lines }) => lines.some((line) => line.productId === productId))
}
