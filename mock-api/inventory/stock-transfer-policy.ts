import { DomainError } from '#kernel/domain-error.ts'
import type {
  StockTransferAction,
  StockTransferAllowedAction,
  StockTransferStatus,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { StockTransfer } from '#mock-api/inventory/stock-transfer.ts'

const ACTIONS: Readonly<Record<StockTransferStatus, readonly StockTransferAction[]>> = {
  draft: ['edit', 'dispatch', 'cancel'],
  in_transit: ['receive', 'cancel'],
  received: [],
  cancelled: [],
}

export function canSeeTransfer(actor: Actor, transfer: StockTransfer): boolean {
  const { fromWarehouseId, toWarehouseId } = transfer.toProps()
  return actor.worksIn(fromWarehouseId) || actor.worksIn(toWarehouseId)
}

export function requireTransferAction(
  actor: Actor,
  transfer: StockTransfer,
  action: StockTransferAction,
): void {
  actor.requirePermission('stock.transfer')
  if (!worksWhereNeeded(actor, transfer, action)) throw new DomainError('other_warehouse_must_act')
}

export function listTransferActions(actor: Actor, transfer: StockTransfer): StockTransferAllowedAction[] {
  return ACTIONS[transfer.toProps().status]
    .filter((action) => actor.can('stock.transfer') && worksWhereNeeded(actor, transfer, action))
    .map((action) => ({ action, allowed: true }))
}

function worksWhereNeeded(actor: Actor, transfer: StockTransfer, action: StockTransferAction): boolean {
  const { fromWarehouseId, toWarehouseId } = transfer.toProps()
  return actor.worksIn(action === 'receive' ? toWarehouseId : fromWarehouseId)
}
