import type { PaymentAction, PaymentAllowedAction, Permission } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { Payment } from '#mock-api/receivables/payment.ts'

const PERMISSIONS: Readonly<Record<PaymentAction, Permission>> = {
  reallocate: 'payment.record',
  cancel: 'payment.cancel',
}

const ACTIONS: readonly PaymentAction[] = ['reallocate', 'cancel']

export function requirePaymentAction(actor: Actor, action: PaymentAction): void {
  actor.requirePermission(PERMISSIONS[action])
}

export function listPaymentActions(actor: Actor, payment: Payment): PaymentAllowedAction[] {
  if (payment.toProps().status !== 'posted') return []
  return ACTIONS.filter((action) => actor.can(PERMISSIONS[action])).map((action) => ({
    action,
    allowed: true,
  }))
}
