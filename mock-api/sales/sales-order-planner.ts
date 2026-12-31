import { toOptionalText } from '#kernel/optional-text.ts'
import type { Database } from '#mock-api/database.ts'
import { planOrderLines, refuseField } from '#mock-api/documents/order-line-planner.ts'
import type { PlannedLine } from '#mock-api/documents/order-lines.ts'
import type { SalesOrderRequest } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { SalesOrder, SalesOrderPlan } from '#mock-api/sales/sales-order.ts'
import { CompanySettingsService } from '#mock-api/settings/company-settings-service.ts'

interface SalesPlanning {
  readonly actor: Actor
  readonly orderedOn: string
  readonly current?: SalesOrder
}

export async function planSalesOrder(
  database: Database,
  request: SalesOrderRequest,
  { actor, orderedOn, current }: SalesPlanning,
): Promise<SalesOrderPlan> {
  await requireParties(database, request)
  const agreed = new Map(current?.toProps().lines.map((line) => [line.productId, line]))
  if (!actor.can('sale.override')) await requireDiscountInLimit(database, request, agreed)

  return {
    customerId: request.customer_id,
    warehouseId: request.warehouse_id,
    deliveryAddress: request.delivery_address.trim(),
    expectedOn: request.expected_on,
    note: toOptionalText(request.note),
    lines: await planOrderLines(database, request.lines, {
      orderedOn,
      priceOf: (_, { id, salePrice }, factor) => {
        const line = agreed.get(id)
        return (line ? line.unitPrice / line.factor : salePrice) * factor
      },
    }),
  }
}

async function requireDiscountInLimit(
  database: Database,
  { lines }: SalesOrderRequest,
  agreed: ReadonlyMap<string, PlannedLine>,
): Promise<void> {
  const { discount_limit_percent: limit } = await new CompanySettingsService(database).get()
  const excess = lines.findIndex(
    ({ product_id, discount_percent }) =>
      discount_percent > Math.max(limit, agreed.get(product_id)?.discountPercent ?? 0),
  )
  if (excess >= 0) throw refuseField(`lines[${excess}].discount_percent`, 'discount_above_limit')
}

async function requireParties(database: Database, request: SalesOrderRequest): Promise<void> {
  const customer = await database.partners.get(request.customer_id)
  const warehouse = await database.warehouses.get(request.warehouse_id)
  if (!customer?.isActive || !customer.roles.includes('customer')) throw refuseField('customer_id')
  if (!warehouse?.isActive || warehouse.kind !== 'storage') throw refuseField('warehouse_id')
}
