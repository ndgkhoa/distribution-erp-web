import type { ProductRecord } from '#mock-api/catalog/product-record.ts'
import type { Database } from '#mock-api/database.ts'
import type { OrderLine } from '#mock-api/documents/order-lines.ts'

interface OrderUse {
  readonly partnerId: string
  readonly warehouseId: string
  readonly isOpen: boolean
  readonly lines: readonly OrderLine[]
}

const OPEN_STATUSES: readonly string[] = ['draft', 'pending_approval', 'approved', 'confirmed']

async function listOrders(database: Database): Promise<OrderUse[]> {
  const purchases = await database.purchaseOrders.toArray()
  const sales = await database.salesOrders.toArray()
  return [
    ...purchases.map(({ supplierId, ...order }) => ({ ...order, partnerId: supplierId })),
    ...sales.map(({ customerId, ...order }) => ({ ...order, partnerId: customerId })),
  ].map((order) => ({ ...order, isOpen: OPEN_STATUSES.includes(order.status) }))
}

export async function isProductOrdered(database: Database, productId: string): Promise<boolean> {
  return (await listOrders(database)).some(({ lines }) => lines.some((line) => line.productId === productId))
}

export async function isConversionLost(
  database: Database,
  { id, baseUnitId, conversions }: ProductRecord,
): Promise<boolean> {
  const factors = new Map([
    [baseUnitId, 1],
    ...conversions.map(({ unitId, factor }) => [unitId, factor] as const),
  ])
  return (await listOrders(database)).some(({ lines }) =>
    lines.some(({ productId, unitId, factor }) => productId === id && factors.get(unitId) !== factor),
  )
}

export async function isPartnerUsed(database: Database, id: string): Promise<boolean> {
  if ((await database.payments.where({ customerId: id }).count()) > 0) return true
  return (await listOrders(database)).some(({ partnerId }) => partnerId === id)
}

export async function isWarehouseOrdered(database: Database, id: string): Promise<boolean> {
  return (await listOrders(database)).some(({ warehouseId }) => warehouseId === id)
}

export async function hasOpenOrders(database: Database, id: string): Promise<boolean> {
  const receipts = await database.goodsReceipts.toArray()
  const deliveries = await database.deliveries.toArray()
  if (
    [...receipts, ...deliveries].some(({ warehouseId, status }) => warehouseId === id && status === 'draft')
  ) {
    return true
  }
  return (await listOrders(database)).some(({ warehouseId, isOpen }) => warehouseId === id && isOpen)
}
