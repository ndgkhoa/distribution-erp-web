import type {
  Permission,
  SalesOrderAction,
  SalesOrderAllowedAction,
  SalesOrderStatus,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { SalesOrder } from '#mock-api/sales/sales-order.ts'

const ACTIONS: Readonly<Record<SalesOrderStatus, readonly SalesOrderAction[]>> = {
  draft: ['edit', 'confirm', 'cancel'],
  confirmed: ['deliver', 'close', 'cancel'],
  completed: [],
  closed: [],
  cancelled: [],
}

const PERMISSIONS: Readonly<Record<SalesOrderAction, Permission>> = {
  edit: 'sale.create',
  confirm: 'sale.create',
  deliver: 'stock.ship',
  close: 'sale.create',
  cancel: 'sale.create',
}

export function canSeeSalesOrder(actor: Actor, order: SalesOrder): boolean {
  const { warehouseId, createdBy } = order.toProps()
  return actor.worksIn(warehouseId) && actor.maySeeOrderOf(createdBy)
}

export function requireSalesOrderAction(actor: Actor, action: SalesOrderAction): void {
  actor.requirePermission(PERMISSIONS[action])
}

export function listSalesOrderActions(
  actor: Actor,
  order: SalesOrder,
  available: ReadonlyMap<string, number>,
): SalesOrderAllowedAction[] {
  return ACTIONS[order.toProps().status]
    .filter((action) => actor.can(PERMISSIONS[action]))
    .map((action) => {
      const reason = findObstacle(order, action, available)
      return reason ? { action, allowed: false, reason } : { action, allowed: true }
    })
}

function findObstacle(
  order: SalesOrder,
  action: SalesOrderAction,
  available: ReadonlyMap<string, number>,
): string | undefined {
  if (action === 'cancel' && order.deliveryStatus !== 'none') return 'already_delivered'
  if (action !== 'confirm') return undefined
  if (order.toProps().lines.length === 0) return 'order_has_no_lines'
  return order.listShort(available).length > 0 ? 'insufficient_stock' : undefined
}
