import type { Database } from '#mock-api/database.ts'
import type { HistoryRecord } from '#mock-api/documents/document-history.ts'
import { toHistoryEntries } from '#mock-api/documents/document-view.ts'
import type {
  NamedReference,
  StockProduct,
  StockTransfer as StockTransferResponse,
  StockTransferSummary,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { loadAvailable } from '#mock-api/inventory/available-stock.ts'
import type { StockTransfer } from '#mock-api/inventory/stock-transfer.ts'
import { listTransferActions } from '#mock-api/inventory/stock-transfer-policy.ts'
import { loadStockProducts } from '#mock-api/inventory/stock-view.ts'

const FIELD_NAMES = [
  ['fromWarehouseId', 'from_warehouse'],
  ['toWarehouseId', 'to_warehouse'],
] as const

interface TransferLookups {
  readonly products: ReadonlyMap<string, StockProduct>
  readonly names: ReadonlyMap<string, string>
  readonly available: ReadonlyMap<string, number>
}

export class StockTransferView {
  private readonly actor: Actor
  private readonly lookups: TransferLookups

  private constructor(actor: Actor, lookups: TransferLookups) {
    this.actor = actor
    this.lookups = lookups
  }

  static async load(database: Database, actor: Actor): Promise<StockTransferView> {
    const products = await loadStockProducts(database)
    const users = await database.users.toArray()
    const warehouses = await database.warehouses.toArray()
    return new StockTransferView(actor, {
      products,
      names: new Map([
        ...users.map(({ id, fullName }) => [id, fullName] as const),
        ...warehouses.map(({ id, name }) => [id, name] as const),
      ]),
      available: await loadAvailable(database),
    })
  }

  toSummary(transfer: StockTransfer): StockTransferSummary {
    const props = transfer.toProps()
    return {
      id: props.id,
      number: props.number,
      status: props.status,
      from_warehouse: this.toReference(props.fromWarehouseId),
      to_warehouse: this.toReference(props.toWarehouseId),
      created_by: this.toReference(props.createdBy),
      created_at: props.createdAt,
      line_count: props.lines.length,
    }
  }

  toDetails(transfer: StockTransfer, history: readonly HistoryRecord[]): StockTransferResponse {
    const { version, note, lines, fromWarehouseId } = transfer.toProps()
    const { products, names, available } = this.lookups
    const seesSource = this.actor.worksIn(fromWarehouseId)
    const seesCost = this.actor.can('product.cost')
    return {
      ...this.toSummary(transfer),
      version,
      note,
      lines: lines.flatMap(({ productId, quantity, value }) => {
        const product = products.get(productId)
        if (!product) return []
        const free = available.get(`${fromWarehouseId}/${productId}`) ?? 0
        return [
          {
            product,
            quantity,
            ...(seesSource && { available: free }),
            ...(seesCost && value !== null && { value }),
          },
        ]
      }),
      history: toHistoryEntries(history, {
        names,
        fields: new Map([...FIELD_NAMES, ...[...products].map(([id, { sku }]) => [id, sku] as const)]),
      }),
      allowed_actions: listTransferActions(this.actor, transfer),
    }
  }

  private toReference(id: string): NamedReference {
    return { id, name: this.lookups.names.get(id) ?? '' }
  }
}
