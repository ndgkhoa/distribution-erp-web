import { toOptionalText } from '#kernel/optional-text.ts'
import type { Database } from '#mock-api/database.ts'
import { planOrderLines, refuseField } from '#mock-api/documents/order-line-planner.ts'
import type { PurchaseOrderRequest } from '#mock-api/generated/types.gen.ts'
import type { PurchaseOrderPlan } from '#mock-api/purchasing/purchase-order-lines.ts'

export async function planOrder(
  database: Database,
  request: PurchaseOrderRequest,
  orderedOn: string,
): Promise<PurchaseOrderPlan> {
  const supplier = await database.partners.get(request.supplier_id)
  const warehouse = await database.warehouses.get(request.warehouse_id)
  if (!supplier?.isActive || !supplier.roles.includes('supplier')) throw refuseField('supplier_id')
  if (!warehouse?.isActive || warehouse.kind !== 'storage') throw refuseField('warehouse_id')

  return {
    supplierId: supplier.id,
    warehouseId: warehouse.id,
    expectedOn: request.expected_on,
    note: toOptionalText(request.note),
    lines: await planOrderLines(database, request.lines, {
      orderedOn,
      priceOf: ({ unit_price }) => unit_price,
    }),
  }
}
