import type {
  Permission,
  SalesOrderAction,
  SalesOrderAllowedAction,
  SalesOrderStatus,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { CreditStanding } from '#mock-api/receivables/credit-standing.ts'
import type { SalesOrder } from '#mock-api/sales/sales-order.ts'

export interface OrderLimits {
  readonly available: ReadonlyMap<string, number>
  readonly credit: CreditStanding | undefined
}

const CREDIT_PROBLEMS: readonly (string | undefined)[] = ['debts_overdue', 'credit_limit_exceeded']

const ACTIONS: Readonly<Record<SalesOrderStatus, readonly SalesOrderAction[]>> = {
  draft: ['edit', 'confirm', 'approve_credit', 'cancel'],
  confirmed: ['deliver', 'close', 'cancel'],
  completed: [],
  closed: [],
  cancelled: [],
}

const PERMISSIONS: Readonly<Record<SalesOrderAction, Permission>> = {
  edit: 'sale.create',
  confirm: 'sale.create',
  approve_credit: 'sale.override',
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
  limits: OrderLimits,
): SalesOrderAllowedAction[] {
  return ACTIONS[order.toProps().status]
    .filter((action) => actor.can(PERMISSIONS[action]))
    .filter((action) => action !== 'approve_credit' || isHeldByCredit(order, limits))
    .map((action) => {
      const reason = findObstacle(order, action, limits)
      return reason ? { action, allowed: false, reason } : { action, allowed: true }
    })
}

export function isHeldByCredit(order: SalesOrder, limits: OrderLimits): boolean {
  return CREDIT_PROBLEMS.includes(findObstacle(order, 'confirm', limits))
}

function findObstacle(
  order: SalesOrder,
  action: SalesOrderAction,
  { available, credit }: OrderLimits,
): string | undefined {
  if (action === 'cancel' && order.deliveryStatus !== 'none') return 'already_delivered'
  if (action !== 'confirm') return undefined
  if (order.toProps().lines.length === 0) return 'order_has_no_lines'
  if (order.listShort(available).length > 0) return 'insufficient_stock'
  return credit?.findProblem(order.totals.total.amount)
}
