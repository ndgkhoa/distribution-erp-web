import type { Clock } from '#kernel/clock.ts'
import type { Database } from '#mock-api/database.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import type { DocumentAction } from '#mock-api/generated/types.gen.ts'
import type { Payment } from '#mock-api/receivables/payment.ts'
import { PaymentRepository } from '#mock-api/receivables/payment-repository.ts'

interface CreditUse {
  readonly customerId: string
  readonly deliveryId: string
  readonly actorId: string
}

interface CreditChange {
  readonly actorId: string
  readonly action: DocumentAction
  readonly changes: HistoryChange[]
}

export class CustomerCredit {
  private readonly payments: PaymentRepository
  private readonly history: DocumentHistory

  constructor(database: Database, clock: Clock) {
    this.payments = new PaymentRepository(database)
    this.history = new DocumentHistory(database, clock)
  }

  async pay({ customerId, deliveryId, actorId }: CreditUse, debt: number): Promise<void> {
    let open = debt
    for (const payment of await this.payments.listPostedOf(customerId)) {
      const { prepaid } = payment
      const changes = payment.useCreditFor(deliveryId, open)
      open -= prepaid - payment.prepaid
      await this.save(payment, { actorId, action: 'use_credit', changes })
    }
  }

  async release({ customerId, deliveryId, actorId }: CreditUse): Promise<void> {
    for (const payment of await this.payments.listPostedOf(customerId)) {
      await this.save(payment, { actorId, action: 'release_credit', changes: payment.release(deliveryId) })
    }
  }

  private async save(payment: Payment, { changes, ...entry }: CreditChange): Promise<void> {
    if (changes.length === 0) return
    await this.payments.save(payment)
    await this.history.record({ documentId: payment.toProps().id, ...entry, changes })
  }
}
