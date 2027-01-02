import type { DateRange } from '#kernel/local-date.ts'
import { isWithin, toLocalDate } from '#kernel/local-date.ts'
import type { Database } from '#mock-api/database.ts'
import type { CustomerLedger, LedgerEntry, LedgerEntryKind } from '#mock-api/generated/types.gen.ts'
import type { PaymentProps } from '#mock-api/receivables/payment.ts'
import type { DeliveryProps } from '#mock-api/sales/delivery.ts'

export interface LedgerChange {
  readonly at: string
  readonly kind: LedgerEntryKind
  readonly document: { readonly id: string; readonly name: string }
  readonly increase: number
  readonly decrease: number
}

type Statement = Omit<CustomerLedger, 'customer'>

export async function loadLedgerChanges(database: Database, customerId: string): Promise<LedgerChange[]> {
  const deliveries = await database.deliveries.where({ customerId }).toArray()
  const payments = await database.payments.where({ customerId }).toArray()
  return [...deliveries.flatMap(listDeliveryChanges), ...payments.flatMap(listPaymentChanges)].toSorted(
    (first, second) => first.at.localeCompare(second.at),
  )
}

export function toStatement(changes: readonly LedgerChange[], { from, to }: DateRange): Statement {
  const opening = from ? sumChanges(changes.filter(({ at }) => dayOf(at) < from)) : 0
  const entries: LedgerEntry[] = []
  let balance = opening
  for (const change of changes.filter(({ at }) => isWithin(dayOf(at), { from, to }))) {
    balance += change.increase - change.decrease
    entries.push({ ...change, balance })
  }
  return {
    opening,
    increase: entries.reduce((sum, { increase }) => sum + increase, 0),
    decrease: entries.reduce((sum, { decrease }) => sum + decrease, 0),
    closing: balance,
    entries,
  }
}

function listDeliveryChanges({ id, number, debt, postedAt, cancelledAt }: DeliveryProps): LedgerChange[] {
  if (!debt || !postedAt) return []
  const document = { id, name: number }
  const posted = { at: postedAt, kind: 'delivery', document, increase: debt.amount, decrease: 0 } as const
  if (!cancelledAt) return [posted]
  return [
    posted,
    { at: cancelledAt, kind: 'delivery_cancelled', document, increase: 0, decrease: debt.amount },
  ]
}

function listPaymentChanges({ id, number, amount, createdAt, cancelledAt }: PaymentProps): LedgerChange[] {
  const document = { id, name: number }
  const paid = { at: createdAt, kind: 'payment', document, increase: 0, decrease: amount } as const
  if (!cancelledAt) return [paid]
  return [paid, { at: cancelledAt, kind: 'payment_cancelled', document, increase: amount, decrease: 0 }]
}

function sumChanges(changes: readonly LedgerChange[]): number {
  return changes.reduce((sum, { increase, decrease }) => sum + increase - decrease, 0)
}

function dayOf(moment: string): string {
  return toLocalDate(new Date(moment))
}
