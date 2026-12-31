import type { ProductRecord } from '#mock-api/catalog/product-record.ts'
import type { Database } from '#mock-api/database.ts'
import type { StockCountLine } from '#mock-api/inventory/stock-count.ts'

export async function loadCountLines(
  database: Database,
  warehouseId: string,
  products: readonly ProductRecord[],
): Promise<StockCountLine[]> {
  const balances = new Map(
    (await database.stockBalances.toArray())
      .filter((balance) => balance.warehouseId === warehouseId)
      .map((balance) => [balance.productId, balance]),
  )
  return products.flatMap(({ id, isSelling, purchasePrice }) => {
    const { onHand = 0, value = 0 } = balances.get(id) ?? {}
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
