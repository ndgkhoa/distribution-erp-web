import type {
  Permission,
  PurchaseOrderAction,
  PurchaseOrderAllowedAction,
  PurchaseOrderStatus,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { PurchaseOrder } from '#mock-api/purchasing/purchase-order.ts'

const ACTIONS: Readonly<Record<PurchaseOrderStatus, readonly PurchaseOrderAction[]>> = {
  draft: ['edit', 'submit', 'cancel'],
  pending_approval: ['approve', 'reject', 'cancel'],
  approved: ['receive', 'close', 'cancel'],
  completed: [],
  closed: [],
  cancelled: [],
}

const PERMISSIONS: Readonly<Record<PurchaseOrderAction, Permission>> = {
  edit: 'purchase.create',
  submit: 'purchase.create',
  approve: 'purchase.approve',
  reject: 'purchase.approve',
  receive: 'stock.receive',
  close: 'purchase.create',
  cancel: 'purchase.create',
}

export function canSeeOrder(actor: Actor, order: PurchaseOrder): boolean {
  return actor.worksIn(order.toProps().warehouseId)
}

export function requireOrderAction(actor: Actor, action: PurchaseOrderAction): void {
  actor.requirePermission(PERMISSIONS[action])
}

export function listOrderActions(actor: Actor, order: PurchaseOrder): PurchaseOrderAllowedAction[] {
  return ACTIONS[order.toProps().status]
    .filter((action) => actor.can(PERMISSIONS[action]))
    .map((action) => {
      const reason = findObstacle(actor, order, action)
      return reason ? { action, allowed: false, reason } : { action, allowed: true }
    })
}

function findObstacle(actor: Actor, order: PurchaseOrder, action: PurchaseOrderAction): string | undefined {
  const { createdBy, lines } = order.toProps()
  if (action === 'approve' && createdBy === actor.userId) return 'self_approval_forbidden'
  if (action === 'submit' && lines.length === 0) return 'order_has_no_lines'
  if (action === 'cancel' && order.receiptStatus !== 'none') return 'already_received'
  return undefined
}
