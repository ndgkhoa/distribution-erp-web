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
  posted: ['return_rejected', 'destroy_rejected', 'cancel'],
  cancelled: [],
}

const REJECTED_ACTIONS: readonly GoodsReceiptAction[] = ['return_rejected', 'destroy_rejected']

const PERMISSIONS: Readonly<Record<GoodsReceiptAction, Permission>> = {
  edit: 'stock.receive',
  post: 'stock.receive',
  return_rejected: 'stock.receive',
  destroy_rejected: 'purchase.approve',
  cancel: 'stock.receive',
}

export function requireReceiptAction(actor: Actor, receipt: GoodsReceipt, action: GoodsReceiptAction): void {
  actor.requirePermission(permissionFor(action, receipt))
}

export function listReceiptActions(actor: Actor, receipt: GoodsReceipt): GoodsReceiptAllowedAction[] {
  return ACTIONS[receipt.toProps().status]
    .filter((action) => receipt.holdsRejected || !REJECTED_ACTIONS.includes(action))
    .filter((action) => actor.can(permissionFor(action, receipt)))
    .map((action) => ({ action, allowed: true }))
}

function permissionFor(action: GoodsReceiptAction, receipt: GoodsReceipt): Permission {
  const undoesPosting = action === 'cancel' && receipt.toProps().status === 'posted'
  return undoesPosting ? 'purchase.approve' : PERMISSIONS[action]
}
