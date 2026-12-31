import type { Clock } from '#kernel/clock.ts'
import { DomainError } from '#kernel/domain-error.ts'
import { toLocalDate } from '#kernel/local-date.ts'
import { toOptionalText } from '#kernel/optional-text.ts'
import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import type { IdempotentRequest } from '#mock-api/documents/idempotency.ts'
import { Idempotency } from '#mock-api/documents/idempotency.ts'
import type { OpenStockCountRequest } from '#mock-api/generated/types.gen.ts'
import { ValidationError } from '#mock-api/http/problem.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { StockCountLine } from '#mock-api/inventory/stock-count.ts'
import { StockCount } from '#mock-api/inventory/stock-count.ts'
import { loadCountLines } from '#mock-api/inventory/stock-count-lines.ts'
import { StockCountRepository } from '#mock-api/inventory/stock-count-repository.ts'

const YEAR_LENGTH = 4

export class StockCountOpener {
  private readonly database: Database
  private readonly clock: Clock
  private readonly counts: StockCountRepository

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
    this.counts = new StockCountRepository(database)
  }

  async open(actor: Actor, body: OpenStockCountRequest, request: IdempotentRequest): Promise<string> {
    actor.requirePermission('stock.count')
    return new Idempotency(this.database).createOnce(request, () => this.create(actor, body))
  }

  private async create(actor: Actor, body: OpenStockCountRequest): Promise<string> {
    await this.requireWarehouse(actor, body.warehouse_id)
    const categoryName = await this.findCategoryName(body.category_id)
    const lines = await this.loadLines(body)
    await this.requireNoOverlap(body.warehouse_id, lines)

    const now = this.clock()
    const count = StockCount.open({
      id: crypto.randomUUID(),
      number: await new DocumentNumbers(this.database).next(
        'SC',
        Number(toLocalDate(now).slice(0, YEAR_LENGTH)),
      ),
      warehouseId: body.warehouse_id,
      categoryName,
      note: toOptionalText(body.note),
      createdBy: actor.userId,
      createdAt: now.toISOString(),
      lines,
    })
    const { id } = count.toProps()
    await this.counts.save(count)
    await new DocumentHistory(this.database, this.clock).record({
      documentId: id,
      actorId: actor.userId,
      action: 'open',
    })
    return id
  }

  private async requireWarehouse(actor: Actor, id: string): Promise<void> {
    const warehouse = await this.database.warehouses.get(id)
    if (warehouse?.kind !== 'storage' || !actor.worksIn(id)) throw new DomainError('not_found')
    if (!warehouse.isActive) throw new ValidationError([{ field: 'warehouse_id', code: 'not_available' }])
  }

  private async findCategoryName(id: string | null): Promise<string | null> {
    const categories = await this.database.categories.toArray()
    if (id === null) return null
    const category = categories.find((candidate) => candidate.id === id)
    if (!category) throw new ValidationError([{ field: 'category_id', code: 'not_available' }])
    return category.name
  }

  private async loadLines({ warehouse_id, category_id }: OpenStockCountRequest): Promise<StockCountLine[]> {
    const products = (await this.database.products.toArray())
      .filter(({ categoryId }) => category_id === null || categoryId === category_id)
      .toSorted((a, b) => a.sku.localeCompare(b.sku))
    return loadCountLines(this.database, warehouse_id, products)
  }

  private async requireNoOverlap(warehouseId: string, lines: readonly StockCountLine[]): Promise<void> {
    const productIds = new Set(lines.map(({ productId }) => productId))
    const overlapping = (await this.counts.listOpenIn(warehouseId)).find((count) =>
      count.toProps().lines.some(({ productId }) => productIds.has(productId)),
    )
    if (overlapping) {
      throw new DomainError('count_already_open', { number: overlapping.toProps().number })
    }
  }
}
