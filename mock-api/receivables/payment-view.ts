import type { Database } from '#mock-api/database.ts'
import type { HistoryRecord } from '#mock-api/documents/document-history.ts'
import { toHistoryEntries } from '#mock-api/documents/document-view.ts'
import type {
  NamedReference,
  Payment as PaymentResponse,
  PaymentSummary,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { DeliveryDebt } from '#mock-api/receivables/customer-debt.ts'
import { sumPaid, toDebt } from '#mock-api/receivables/customer-debt.ts'
import type { Payment } from '#mock-api/receivables/payment.ts'
import { listPaymentActions } from '#mock-api/receivables/payment-policy.ts'

interface PaymentLookups {
  readonly names: ReadonlyMap<string, string>
  readonly addresses: ReadonlyMap<string, string>
  readonly debts: ReadonlyMap<string, DeliveryDebt>
}

export class PaymentView {
  private readonly actor: Actor
  private readonly lookups: PaymentLookups

  private constructor(actor: Actor, lookups: PaymentLookups) {
    this.actor = actor
    this.lookups = lookups
  }

  static async load(database: Database, actor: Actor): Promise<PaymentView> {
    const partners = await database.partners.toArray()
    const users = await database.users.toArray()
    const deliveries = await database.deliveries.toArray()
    const paid = sumPaid(await database.payments.toArray())
    return new PaymentView(actor, {
      names: new Map([
        ...partners.map(({ id, name }) => [id, name] as const),
        ...users.map(({ id, fullName }) => [id, fullName] as const),
        ...deliveries.map(({ id, number }) => [id, number] as const),
      ]),
      addresses: new Map(partners.map(({ id, billingAddress }) => [id, billingAddress])),
      debts: new Map(
        deliveries.flatMap((delivery) => {
          const debt = toDebt(delivery, paid)
          return debt ? [[delivery.id, debt] as const] : []
        }),
      ),
    })
  }

  toSummary(payment: Payment): PaymentSummary {
    const props = payment.toProps()
    return {
      id: props.id,
      number: props.number,
      status: props.status,
      customer: this.toReference(props.customerId),
      method: props.method,
      amount: props.amount,
      prepaid: payment.prepaid,
      created_by: this.toReference(props.createdBy),
      created_at: props.createdAt,
      cancelled_at: props.cancelledAt,
    }
  }

  toDetails(payment: Payment, history: readonly HistoryRecord[]): PaymentResponse {
    const { version, customerId, payer, bankReference, note, allocations } = payment.toProps()
    const { names, addresses, debts } = this.lookups
    return {
      ...this.toSummary(payment),
      customer_address: addresses.get(customerId) ?? '',
      payer,
      bank_reference: bankReference,
      note,
      version,
      allocations: allocations.map(({ deliveryId, amount }) => ({
        delivery: this.toReference(deliveryId),
        due_on: debts.get(deliveryId)?.dueOn ?? null,
        open: debts.get(deliveryId)?.open ?? 0,
        amount,
      })),
      history: toHistoryEntries(history, { names, fields: names }),
      allowed_actions: listPaymentActions(this.actor, payment),
    }
  }

  private toReference(id: string): NamedReference {
    return { id, name: this.lookups.names.get(id) ?? '' }
  }
}
