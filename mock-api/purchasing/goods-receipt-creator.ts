import type { Clock } from '#kernel/clock.ts'
import { DomainError } from '#kernel/domain-error.ts'
import { toLocalDate } from '#kernel/local-date.ts'
import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import type { IdempotentRequest } from '#mock-api/documents/idempotency.ts'
import { Idempotency } from '#mock-api/documents/idempotency.ts'
import type { GoodsReceiptRequest } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { GoodsReceipt } from '#mock-api/purchasing/goods-receipt.ts'
import { planReceipt } from '#mock-api/purchasing/goods-receipt-planner.ts'
import { GoodsReceiptRepository } from '#mock-api/purchasing/goods-receipt-repository.ts'
import { canSeeOrder } from '#mock-api/purchasing/purchase-order-policy.ts'
import { PurchaseOrderRepository } from '#mock-api/purchasing/purchase-order-repository.ts'

const YEAR_LENGTH = 4

export class GoodsReceiptCreator {
  private readonly database: Database
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
  }

  async create(actor: Actor, body: GoodsReceiptRequest, request: IdempotentRequest): Promise<string> {
    actor.requirePermission('stock.receive')
    return new Idempotency(this.database).createOnce(request, () => this.save(actor, body))
  }

  private async save(actor: Actor, { order_id, ...body }: GoodsReceiptRequest): Promise<string> {
    const order = await new PurchaseOrderRepository(this.database).find(order_id)
    if (!order || !canSeeOrder(actor, order)) throw new DomainError('not_found')
    const { supplierId, warehouseId } = order.toProps()
    const { quarantineId } = (await this.database.warehouses.get(warehouseId)) ?? {}
    if (!quarantineId) throw new Error(`The warehouse ${warehouseId} has no place for rejected goods`)
    const content = planReceipt(order, body)

    const now = this.clock()
    const year = Number(toLocalDate(now).slice(0, YEAR_LENGTH))
    const origin = {
      id: crypto.randomUUID(),
      number: await new DocumentNumbers(this.database).next('GR', year),
      orderId: order_id,
      supplierId,
      warehouseId,
      quarantineId,
      createdBy: actor.userId,
      createdAt: now.toISOString(),
    }
    await new GoodsReceiptRepository(this.database).save(GoodsReceipt.create(origin, content))
    await new DocumentHistory(this.database, this.clock).record({
      documentId: origin.id,
      actorId: actor.userId,
      action: 'create',
    })
    return origin.id
  }
}
