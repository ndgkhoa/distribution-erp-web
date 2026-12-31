import { DomainError } from '#kernel/domain-error.ts'
import { toOptionalText } from '#kernel/optional-text.ts'
import type { Database } from '#mock-api/database.ts'
import type { StockTransferRequest } from '#mock-api/generated/types.gen.ts'
import { ValidationError } from '#mock-api/http/problem.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { StockTransferPlan } from '#mock-api/inventory/stock-transfer.ts'

export async function planTransfer(
  database: Database,
  actor: Actor,
  request: StockTransferRequest,
): Promise<StockTransferPlan> {
  const warehouses = await database.warehouses.toArray()
  const products = new Set(await database.products.toCollection().primaryKeys())
  const inUse = new Set(
    warehouses.filter(({ kind, isActive }) => kind === 'storage' && isActive).map(({ id }) => id),
  )
  const { from_warehouse_id: from, to_warehouse_id: to, lines } = request

  if (!actor.worksIn(from)) throw new DomainError('not_found')
  if (!inUse.has(from)) throw new ValidationError([{ field: 'from_warehouse_id', code: 'not_available' }])
  if (!inUse.has(to)) throw new ValidationError([{ field: 'to_warehouse_id', code: 'not_available' }])
  if (from === to) throw new ValidationError([{ field: 'to_warehouse_id', code: 'same_warehouse' }])
  const unknown = lines.findIndex(({ product_id }) => !products.has(product_id))
  if (unknown >= 0) {
    throw new ValidationError([{ field: `lines[${unknown}].product_id`, code: 'not_available' }])
  }

  return {
    fromWarehouseId: from,
    toWarehouseId: to,
    note: toOptionalText(request.note),
    lines: lines.map(({ product_id, quantity }) => ({ productId: product_id, quantity })),
  }
}
