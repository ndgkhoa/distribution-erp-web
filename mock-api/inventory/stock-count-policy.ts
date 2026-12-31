import type {
  Permission,
  StockCountAction,
  StockCountAllowedAction,
  StockCountStatus,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { StockCount } from '#mock-api/inventory/stock-count.ts'

const ACTIONS: Readonly<Record<StockCountStatus, readonly StockCountAction[]>> = {
  draft: ['enter', 'submit', 'cancel'],
  pending_approval: ['approve', 'reject', 'cancel'],
  posted: ['cancel'],
  cancelled: [],
}

export function requireAnyCountPermission(actor: Actor): void {
  if (!actor.can('stock.count.approve')) actor.requirePermission('stock.count')
}

export function requireCountAction(actor: Actor, count: StockCount, action: StockCountAction): void {
  actor.requirePermission(permissionFor(action, count.toProps().status))
}

export function listAllowedActions(actor: Actor, count: StockCount): StockCountAllowedAction[] {
  const { status } = count.toProps()
  return ACTIONS[status]
    .filter((action) => actor.can(permissionFor(action, status)))
    .map((action) =>
      action === 'approve' && count.isCountedBy(actor.userId)
        ? { action, allowed: false, reason: 'self_approval_forbidden' }
        : { action, allowed: true },
    )
}

function permissionFor(action: StockCountAction, status: StockCountStatus): Permission {
  const needsManager = action === 'approve' || action === 'reject' || status === 'posted'
  return needsManager ? 'stock.count.approve' : 'stock.count'
}
