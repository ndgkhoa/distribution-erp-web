import { spreadOver } from '#kernel/allocation.ts'
import type { Clock } from '#kernel/clock.ts'
import { toLocalDate } from '#kernel/local-date.ts'
import { toOptionalText } from '#kernel/optional-text.ts'
import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import type { IdempotentRequest } from '#mock-api/documents/idempotency.ts'
import { Idempotency } from '#mock-api/documents/idempotency.ts'
import type { PaymentRequest } from '#mock-api/generated/types.gen.ts'
import { ValidationError } from '#mock-api/http/problem.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { DeliveryDebt } from '#mock-api/receivables/customer-debt.ts'
import { loadCustomerDebt } from '#mock-api/receivables/customer-debt.ts'
import type { Allocation } from '#mock-api/receivables/payment.ts'
import { Payment } from '#mock-api/receivables/payment.ts'
import { PaymentRepository } from '#mock-api/receivables/payment-repository.ts'

const YEAR_LENGTH = 4

export class PaymentCreator {
  private readonly database: Database
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
  }

  async create(actor: Actor, body: PaymentRequest, request: IdempotentRequest): Promise<string> {
    actor.requirePermission('payment.record')
    return new Idempotency(this.database).createOnce(request, () => this.record(actor, body))
  }

  private async record(actor: Actor, body: PaymentRequest): Promise<string> {
    const customer = await this.database.partners.get(body.customer_id)
    if (!customer?.roles.includes('customer')) {
      throw new ValidationError([{ field: 'customer_id', code: 'not_available' }])
    }

    const now = this.clock()
    const year = Number(toLocalDate(now).slice(0, YEAR_LENGTH))
    const { openDebts } = await loadCustomerDebt(this.database, customer.id)
    const wanted = body.allocations?.map(({ delivery_id, amount }) => ({ deliveryId: delivery_id, amount }))
    const payment = Payment.record(
      {
        id: crypto.randomUUID(),
        number: await new DocumentNumbers(this.database).next('PM', year),
        createdBy: actor.userId,
        createdAt: now.toISOString(),
      },
      {
        customerId: customer.id,
        method: body.method,
        amount: body.amount,
        payer: toOptionalText(body.payer),
        bankReference: toOptionalText(body.bank_reference),
        note: toOptionalText(body.note),
      },
      {
        allocations: wanted ?? payByDueDate(body.amount, openDebts),
        openAmounts: new Map(openDebts.map(({ deliveryId, open }) => [deliveryId, open])),
      },
    )
    await new PaymentRepository(this.database).save(payment)
    const { id } = payment.toProps()
    await new DocumentHistory(this.database, this.clock).record({
      documentId: id,
      actorId: actor.userId,
      action: 'create',
    })
    return id
  }
}

function payByDueDate(amount: number, debts: readonly DeliveryDebt[]): Allocation[] {
  const parts = spreadOver(
    amount,
    debts.map(({ open }) => open),
  )
  return debts.map(({ deliveryId }, index) => ({ deliveryId, amount: parts[index] ?? 0 }))
}
