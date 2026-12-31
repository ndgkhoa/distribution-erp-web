import type { Database } from '#mock-api/database.ts'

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
