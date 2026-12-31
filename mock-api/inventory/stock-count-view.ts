import type { Database } from '#mock-api/database.ts'
import type { HistoryRecord } from '#mock-api/documents/document-history.ts'
import type {
  DocumentHistoryEntry,
  NamedReference,
  StockCount as StockCountResponse,
  StockCountLine as StockCountLineResponse,
  StockCountSummary,
  StockProduct,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { StockBalance } from '#mock-api/inventory/stock-balance.ts'
import type { StockCount, StockCountLine } from '#mock-api/inventory/stock-count.ts'
import { differenceOf } from '#mock-api/inventory/stock-count.ts'
import { listAllowedActions } from '#mock-api/inventory/stock-count-policy.ts'
import { loadStockProducts } from '#mock-api/inventory/stock-view.ts'

export class StockCountView {
  private readonly actor: Actor
  private readonly products: ReadonlyMap<string, StockProduct>
  private readonly names: ReadonlyMap<string, string>

  private constructor(
    actor: Actor,
    products: ReadonlyMap<string, StockProduct>,
    names: ReadonlyMap<string, string>,
  ) {
    this.actor = actor
    this.products = products
    this.names = names
  }

  static async load(database: Database, actor: Actor): Promise<StockCountView> {
    const products = await loadStockProducts(database)
    const users = await database.users.toArray()
    const warehouses = await database.warehouses.toArray()
    const names = new Map([
      ...users.map(({ id, fullName }) => [id, fullName] as const),
      ...warehouses.map(({ id, name }) => [id, name] as const),
    ])
    return new StockCountView(actor, products, names)
  }

  private get canSeeCost(): boolean {
    return this.actor.can('product.cost')
  }

  toSummary(count: StockCount): StockCountSummary {
    const { id, number, status, warehouseId, categoryName, createdBy, createdAt, lines } = count.toProps()
    const differences = lines.map((line) => differenceOf(line))
    const estimates = lines.map(estimateValue)
    return {
      id,
      number,
      status,
      warehouse: this.toReference(warehouseId),
      category_name: categoryName,
      created_by: this.toReference(createdBy),
      created_at: createdAt,
      line_count: lines.length,
      counted_line_count: differences.filter((difference) => difference !== null).length,
      difference_count: differences.filter(Boolean).length,
      ...(this.canSeeCost && { estimated_value: estimates.reduce((sum, value) => sum + value, 0) }),
    }
  }

  toDetails(count: StockCount, history: readonly HistoryRecord[]): StockCountResponse {
    const { version, note, lines } = count.toProps()
    return {
      ...this.toSummary(count),
      version,
      note,
      lines: lines.flatMap((line) => this.toLines(line)),
      history: history.map((entry) => this.toHistoryEntry(entry)),
      allowed_actions: listAllowedActions(this.actor, count),
    }
  }

  private toLines(line: StockCountLine): StockCountLineResponse[] {
    const product = this.products.get(line.productId)
    if (!product) return []
    return [
      {
        product,
        recorded: line.recordedQty,
        counted: line.countedQty,
        difference: differenceOf(line),
        reason: line.reason,
        ...(this.canSeeCost && { estimated_value: estimateValue(line) }),
      },
    ]
  }

  private toHistoryEntry({ id, at, actorId, action, reason, changes }: HistoryRecord): DocumentHistoryEntry {
    return {
      id: String(id),
      at,
      actor: this.toReference(actorId),
      action,
      reason: reason ?? null,
      changes: (changes ?? []).map(({ field, from, to }) => ({
        field: this.products.get(field)?.sku ?? field,
        from: toText(from),
        to: toText(to),
      })),
    }
  }

  private toReference(id: string): NamedReference {
    return { id, name: this.names.get(id) ?? '' }
  }
}

function estimateValue(line: StockCountLine): number {
  const { productId, recordedQty, recordedValue, purchasePrice } = line
  const recorded = StockBalance.restore({
    warehouseId: '',
    productId,
    onHand: recordedQty,
    value: recordedValue,
  })
  return recorded.estimate(differenceOf(line) ?? 0, purchasePrice)
}

function toText(value: string | number | null): string | null {
  return value === null ? null : String(value)
}
