import type { ProductRecord } from '#mock-api/catalog/product-record.ts'
import type { Database } from '#mock-api/database.ts'
import type { RecordedStock, StockCountLine } from '#mock-api/inventory/stock-count.ts'

export async function loadRecordedStock(database: Database, warehouseId: string): Promise<RecordedStock> {
  const balances = await database.stockBalances.toArray()
  return new Map(
    balances
      .filter((balance) => balance.warehouseId === warehouseId)
      .map((balance) => [balance.productId, balance]),
  )
}

export async function loadCountLines(
  database: Database,
  warehouseId: string,
  products: readonly ProductRecord[],
): Promise<StockCountLine[]> {
  const stock = await loadRecordedStock(database, warehouseId)
  return products.flatMap(({ id, isSelling, purchasePrice }) => {
    const { onHand = 0, value = 0 } = stock.get(id) ?? {}
    if (!isSelling && onHand === 0) return []
    return [
      {
        productId: id,
        recordedQty: onHand,
        recordedValue: value,
        purchasePrice,
        countedQty: null,
        reason: null,
      },
    ]
  })
}
