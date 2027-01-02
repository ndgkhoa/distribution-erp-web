import type { Database } from '#mock-api/database.ts'
import type { PaymentProps } from '#mock-api/receivables/payment.ts'
import { PaymentRepository } from '#mock-api/receivables/payment-repository.ts'
import type { DeliveryProps } from '#mock-api/sales/delivery.ts'

export interface DeliveryDebt {
  readonly deliveryId: string
  readonly number: string
  readonly dueOn: string
  readonly amount: number
  readonly paid: number
  readonly open: number
}

export interface CustomerDebt {
  readonly openDebts: readonly DeliveryDebt[]
  readonly prepaid: number
}

export function sumPaid(payments: readonly PaymentProps[]): Map<string, number> {
  const paid = new Map<string, number>()
  for (const { status, allocations } of payments) {
    if (status !== 'posted') continue
    for (const { deliveryId, amount } of allocations) {
      paid.set(deliveryId, (paid.get(deliveryId) ?? 0) + amount)
    }
  }
  return paid
}

export function toDebt(delivery: DeliveryProps, paid: ReadonlyMap<string, number>): DeliveryDebt | undefined {
  const { id, number, status, debt } = delivery
  if (status !== 'posted' || !debt) return undefined
  const paidAmount = paid.get(id) ?? 0
  return { deliveryId: id, number, ...debt, paid: paidAmount, open: debt.amount - paidAmount }
}

export async function loadCustomerDebt(database: Database, customerId: string): Promise<CustomerDebt> {
  const payments = await new PaymentRepository(database).listPostedOf(customerId)
  const deliveries = await database.deliveries.where({ customerId }).toArray()
  const paid = sumPaid(payments.map((payment) => payment.toProps()))
  return {
    openDebts: deliveries
      .flatMap((delivery) => toDebt(delivery, paid) ?? [])
      .filter(({ open }) => open > 0)
      .toSorted(compareDueDates),
    prepaid: payments.reduce((sum, payment) => sum + payment.prepaid, 0),
  }
}

function compareDueDates(first: DeliveryDebt, second: DeliveryDebt): number {
  return first.dueOn.localeCompare(second.dueOn) || first.number.localeCompare(second.number)
}
