import type {
  GoodsReceiptAction,
  GoodsReceiptAllowedAction,
  GoodsReceiptStatus,
  Permission,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { GoodsReceipt } from '#mock-api/purchasing/goods-receipt.ts'

const ACTIONS: Readonly<Record<GoodsReceiptStatus, readonly GoodsReceiptAction[]>> = {
  draft: ['edit', 'post', 'cancel'],
  posted: ['cancel'],
  cancelled: [],
}

export function requireReceiptAction(actor: Actor, receipt: GoodsReceipt): void {
  actor.requirePermission(permissionFor(receipt))
}

export function listReceiptActions(actor: Actor, receipt: GoodsReceipt): GoodsReceiptAllowedAction[] {
  if (!actor.can(permissionFor(receipt))) return []
  return ACTIONS[receipt.toProps().status].map((action) => ({ action, allowed: true }))
}

function permissionFor(receipt: GoodsReceipt): Permission {
  return receipt.toProps().status === 'posted' ? 'purchase.approve' : 'stock.receive'
}
