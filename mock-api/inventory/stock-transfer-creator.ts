import type { Clock } from '#kernel/clock.ts'
import { toLocalDate } from '#kernel/local-date.ts'
import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import type { IdempotentRequest } from '#mock-api/documents/idempotency.ts'
import { Idempotency } from '#mock-api/documents/idempotency.ts'
import type { StockTransferRequest } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { StockTransfer } from '#mock-api/inventory/stock-transfer.ts'
import { planTransfer } from '#mock-api/inventory/stock-transfer-planner.ts'
import { StockTransferRepository } from '#mock-api/inventory/stock-transfer-repository.ts'

const YEAR_LENGTH = 4

export class StockTransferCreator {
  private readonly database: Database
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
  }

  async create(actor: Actor, body: StockTransferRequest, request: IdempotentRequest): Promise<string> {
    actor.requirePermission('stock.transfer')
    return new Idempotency(this.database).createOnce(request, () => this.save(actor, body))
  }

  private async save(actor: Actor, body: StockTransferRequest): Promise<string> {
    const plan = await planTransfer(this.database, actor, body)
    const warehouses = await this.database.warehouses.toArray()
    const now = this.clock()
    const year = Number(toLocalDate(now).slice(0, YEAR_LENGTH))
    const origin = {
      id: crypto.randomUUID(),
      number: await new DocumentNumbers(this.database).next('TF', year),
      transitId: warehouses.find(({ kind }) => kind === 'transit')?.id ?? '',
      createdBy: actor.userId,
      createdAt: now.toISOString(),
    }
    await new StockTransferRepository(this.database).save(StockTransfer.create(origin, plan))
    await new DocumentHistory(this.database, this.clock).record({
      documentId: origin.id,
      actorId: actor.userId,
      action: 'create',
    })
    return origin.id
  }
}
