import type { Clock } from '#kernel/clock.ts'
import { DomainError } from '#kernel/domain-error.ts'
import { toLocalDate } from '#kernel/local-date.ts'
import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import type { IdempotentRequest } from '#mock-api/documents/idempotency.ts'
import { Idempotency } from '#mock-api/documents/idempotency.ts'
import type { DeliveryRequest } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { Delivery } from '#mock-api/sales/delivery.ts'
import { planDelivery } from '#mock-api/sales/delivery-planner.ts'
import { DeliveryRepository } from '#mock-api/sales/delivery-repository.ts'
import { canSeeSalesOrder } from '#mock-api/sales/sales-order-policy.ts'
import { SalesOrderRepository } from '#mock-api/sales/sales-order-repository.ts'

const YEAR_LENGTH = 4

export class DeliveryCreator {
  private readonly database: Database
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
  }

  async create(actor: Actor, body: DeliveryRequest, request: IdempotentRequest): Promise<string> {
    actor.requirePermission('stock.ship')
    return new Idempotency(this.database).createOnce(request, () => this.save(actor, body))
  }

  private async save(actor: Actor, { order_id, ...body }: DeliveryRequest): Promise<string> {
    const order = await new SalesOrderRepository(this.database).find(order_id)
    if (!order || !canSeeSalesOrder(actor, order)) throw new DomainError('not_found')
    const { customerId, warehouseId, createdBy } = order.toProps()
    const content = planDelivery(order, body)

    const now = this.clock()
    const year = Number(toLocalDate(now).slice(0, YEAR_LENGTH))
    const origin = {
      id: crypto.randomUUID(),
      number: await new DocumentNumbers(this.database).next('DO', year),
      orderId: order_id,
      customerId,
      warehouseId,
      salespersonId: createdBy,
      createdBy: actor.userId,
      createdAt: now.toISOString(),
    }
    await new DeliveryRepository(this.database).save(Delivery.create(origin, content))
    await new DocumentHistory(this.database, this.clock).record({
      documentId: origin.id,
      actorId: actor.userId,
      action: 'create',
    })
    return origin.id
  }
}
