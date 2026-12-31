import type {
  DeliveryAction,
  DeliveryAllowedAction,
  DeliveryStatus,
  Permission,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { Delivery } from '#mock-api/sales/delivery.ts'

const ACTIONS: Readonly<Record<DeliveryStatus, readonly DeliveryAction[]>> = {
  draft: ['edit', 'post', 'cancel'],
  posted: ['cancel'],
  cancelled: [],
}

export function canSeeDelivery(actor: Actor, delivery: Delivery): boolean {
  const { warehouseId, salespersonId } = delivery.toProps()
  return actor.worksIn(warehouseId) && actor.maySeeOrderOf(salespersonId)
}

export function requireDeliveryAction(actor: Actor, delivery: Delivery): void {
  actor.requirePermission(permissionFor(delivery))
}

export function listDeliveryActions(actor: Actor, delivery: Delivery): DeliveryAllowedAction[] {
  if (!actor.can(permissionFor(delivery))) return []
  return ACTIONS[delivery.toProps().status].map((action) => ({ action, allowed: true }))
}

function permissionFor(delivery: Delivery): Permission {
  return delivery.toProps().status === 'posted' ? 'sale.override' : 'stock.ship'
}
