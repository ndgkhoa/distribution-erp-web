import type { Database } from '#mock-api/database.ts'
import { StockCountRepository } from '#mock-api/inventory/stock-count-repository.ts'
import { StockTransferRepository } from '#mock-api/inventory/stock-transfer-repository.ts'
import { hasOpenOrders, isWarehouseOrdered } from '#mock-api/purchasing/purchase-usage.ts'

async function hasStockMovements(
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
  if ((await new StockCountRepository(database).listOpenIn(warehouseId)).length > 0) return true
  if (await hasOpenOrders(database, warehouseId)) return true
  const transfers = await new StockTransferRepository(database).listNaming(warehouseId)
  return transfers.some(({ isOpen }) => isOpen)
}

export async function isNamedInStock(database: Database, productId: string): Promise<boolean> {
  if (await hasStockMovements(database, { productId })) return true
  const counts = await database.stockCounts.toArray()
  const transfers = await database.stockTransfers.toArray()
  return [...counts, ...transfers].some(({ lines }) => lines.some((line) => line.productId === productId))
}

export async function isNamedInDocuments(database: Database, warehouseId: string): Promise<boolean> {
  if (await hasStockMovements(database, { warehouseId })) return true
  if ((await database.stockCounts.where({ warehouseId }).count()) > 0) return true
  if (await isWarehouseOrdered(database, warehouseId)) return true
  return (await new StockTransferRepository(database).listNaming(warehouseId)).length > 0
}
