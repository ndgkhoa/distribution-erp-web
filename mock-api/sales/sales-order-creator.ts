import type { Clock } from '#kernel/clock.ts'
import { toLocalDate } from '#kernel/local-date.ts'
import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import type { IdempotentRequest } from '#mock-api/documents/idempotency.ts'
import { Idempotency } from '#mock-api/documents/idempotency.ts'
import type { SalesOrderRequest } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { SalesOrder } from '#mock-api/sales/sales-order.ts'
import { planSalesOrder } from '#mock-api/sales/sales-order-planner.ts'
import { SalesOrderRepository } from '#mock-api/sales/sales-order-repository.ts'

const YEAR_LENGTH = 4

export class SalesOrderCreator {
  private readonly database: Database
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
  }

  async create(actor: Actor, body: SalesOrderRequest, request: IdempotentRequest): Promise<string> {
    actor.requirePermission('sale.create')
    return new Idempotency(this.database).createOnce(request, () => this.save(actor, body))
  }

  private async save(actor: Actor, body: SalesOrderRequest): Promise<string> {
    const now = this.clock()
    const orderedOn = toLocalDate(now)
    const plan = await planSalesOrder(this.database, body, { actor, day: orderedOn })
    const origin = {
      id: crypto.randomUUID(),
      number: await new DocumentNumbers(this.database).next('SO', Number(orderedOn.slice(0, YEAR_LENGTH))),
      orderedOn,
      createdBy: actor.userId,
      createdAt: now.toISOString(),
    }
    await new SalesOrderRepository(this.database).save(SalesOrder.create(origin, plan))
    await new DocumentHistory(this.database, this.clock).record({
      documentId: origin.id,
      actorId: actor.userId,
      action: 'create',
    })
    return origin.id
  }
}
