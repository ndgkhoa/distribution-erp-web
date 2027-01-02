import type { z } from 'zod'

import type { Clock } from '#kernel/clock.ts'
import { DomainError } from '#kernel/domain-error.ts'
import { isWithin, toLocalDate } from '#kernel/local-date.ts'
import { toSearchText } from '#kernel/search-text.ts'
import type { Database } from '#mock-api/database.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import type { DocumentCommand } from '#mock-api/documents/document-version.ts'
import { assertCurrentVersion } from '#mock-api/documents/document-version.ts'
import type {
  OpenDebts,
  Payment as PaymentResponse,
  PaymentAction,
  PaymentPage,
  PaymentSummary,
} from '#mock-api/generated/types.gen.ts'
import type { zListPaymentsQuery } from '#mock-api/generated/zod.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { loadCustomerDebt } from '#mock-api/receivables/customer-debt.ts'
import type { Allocation, Payment } from '#mock-api/receivables/payment.ts'
import { requirePaymentAction } from '#mock-api/receivables/payment-policy.ts'
import { PaymentRepository } from '#mock-api/receivables/payment-repository.ts'
import { PaymentView } from '#mock-api/receivables/payment-view.ts'

type PaymentQuery = z.output<typeof zListPaymentsQuery>

interface PaymentStep {
  readonly action: PaymentAction
  readonly perform: (payment: Payment) => HistoryChange[] | Promise<HistoryChange[]>
}

export class PaymentService {
  private readonly database: Database
  private readonly payments: PaymentRepository
  private readonly history: DocumentHistory
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
    this.payments = new PaymentRepository(database)
    this.history = new DocumentHistory(database, clock)
  }

  async list(actor: Actor, query: PaymentQuery): Promise<PaymentPage> {
    actor.requirePermission('payment.read')
    const view = await PaymentView.load(this.database, actor)
    const matches = (await this.payments.listLatestFirst())
      .map((payment) => view.toSummary(payment))
      .filter((payment) => isMatch(payment, query))
    const start = (query.page - 1) * query.page_size
    return {
      items: matches.slice(start, start + query.page_size),
      total: matches.length,
      amount: matches
        .filter(({ status }) => status === 'posted')
        .reduce((sum, { amount }) => sum + amount, 0),
    }
  }

  async get(actor: Actor, id: string): Promise<PaymentResponse> {
    actor.requirePermission('payment.read')
    const payment = await this.load(id)
    const view = await PaymentView.load(this.database, actor)
    return view.toDetails(payment, await this.history.list(id))
  }

  async listOpenDebts(actor: Actor, customerId: string): Promise<OpenDebts> {
    actor.requirePermission('receivable.read')
    const customer = await this.database.partners.get(customerId)
    if (!customer?.roles.includes('customer')) throw new DomainError('not_found')
    const { openDebts, prepaid } = await loadCustomerDebt(this.database, customerId)
    return {
      items: openDebts.map(({ deliveryId, number, dueOn, amount, paid, open }) => ({
        delivery: { id: deliveryId, name: number },
        due_on: dueOn,
        amount,
        paid,
        open,
      })),
      prepaid,
    }
  }

  async reallocate(
    actor: Actor,
    command: DocumentCommand,
    allocations: readonly Allocation[],
  ): Promise<PaymentResponse> {
    return this.take(actor, command, {
      action: 'reallocate',
      perform: async (payment) => {
        const { openDebts } = await loadCustomerDebt(this.database, payment.toProps().customerId)
        return payment.allocate({
          allocations,
          openAmounts: new Map(openDebts.map(({ deliveryId, open }) => [deliveryId, open])),
        })
      },
    })
  }

  async cancel(actor: Actor, command: DocumentCommand): Promise<PaymentResponse> {
    return this.take(actor, command, {
      action: 'cancel',
      perform: (payment) => {
        payment.cancel(this.clock().toISOString())
        return []
      },
    })
  }

  private async take(
    actor: Actor,
    { id, version, reason }: DocumentCommand,
    { action, perform }: PaymentStep,
  ): Promise<PaymentResponse> {
    await this.database.transact(async () => {
      requirePaymentAction(actor, action)
      const payment = await this.load(id)
      assertCurrentVersion(payment.toProps().version, version)
      const changes = await perform(payment)
      await this.payments.save(payment)
      if (action === 'reallocate' && changes.length === 0) return
      await this.history.record({
        documentId: id,
        actorId: actor.userId,
        action,
        ...(reason && { reason }),
        ...(changes.length > 0 && { changes }),
      })
    })
    return this.get(actor, id)
  }

  private async load(id: string): Promise<Payment> {
    const payment = await this.payments.find(id)
    if (!payment) throw new DomainError('not_found')
    return payment
  }
}

function isMatch(payment: PaymentSummary, query: PaymentQuery): boolean {
  const { number, customer, method, status, created_at } = payment
  const isEqual = [
    [query.customer_id, customer.id],
    [query.method, method],
    [query.status, status],
  ].every(([wanted, actual]) => !wanted || wanted === actual)
  const text = toSearchText(`${number} ${customer.name}`)
  return (
    isEqual &&
    isWithin(toLocalDate(new Date(created_at)), query) &&
    text.includes(toSearchText(query.q ?? ''))
  )
}
