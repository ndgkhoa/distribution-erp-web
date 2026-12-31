import type { ProductRecord } from '#mock-api/catalog/product-record.ts'
import type { Database } from '#mock-api/database.ts'
import type { PurchaseOrderStatus } from '#mock-api/purchasing/purchase-order.ts'

const OPEN_STATUSES: readonly PurchaseOrderStatus[] = ['draft', 'pending_approval', 'approved']

export async function isProductOrdered(database: Database, productId: string): Promise<boolean> {
  const orders = await database.purchaseOrders.toArray()
  return orders.some(({ lines }) => lines.some((line) => line.productId === productId))
}

export async function isConversionLost(
  database: Database,
  { id, baseUnitId, conversions }: ProductRecord,
): Promise<boolean> {
  const factors = new Map([
    [baseUnitId, 1],
    ...conversions.map(({ unitId, factor }) => [unitId, factor] as const),
  ])
  const orders = await database.purchaseOrders.toArray()
  return orders.some(({ lines }) =>
    lines.some(({ productId, unitId, factor }) => productId === id && factors.get(unitId) !== factor),
  )
}

export async function isPartnerOrdered(database: Database, partnerId: string): Promise<boolean> {
  const orders = await database.purchaseOrders.toArray()
  return orders.some(({ supplierId }) => supplierId === partnerId)
}

export async function isWarehouseOrdered(database: Database, id: string): Promise<boolean> {
  const orders = await database.purchaseOrders.toArray()
  return orders.some(({ warehouseId }) => warehouseId === id)
}

export async function hasOpenOrders(database: Database, id: string): Promise<boolean> {
  const receipts = await database.goodsReceipts.toArray()
  if (receipts.some(({ warehouseId, status }) => warehouseId === id && status === 'draft')) return true
  const orders = await database.purchaseOrders.toArray()
  return orders.some(({ warehouseId, status }) => warehouseId === id && OPEN_STATUSES.includes(status))
}
