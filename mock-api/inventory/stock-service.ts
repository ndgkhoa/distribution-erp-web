import type { ProductRecord } from '#mock-api/catalog/product-record.ts'
import type { Database } from '#mock-api/database.ts'
import type { StockLine, StockPage, StockProduct } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { loadReserved } from '#mock-api/inventory/available-stock.ts'
import { StockBalance } from '#mock-api/inventory/stock-balance.ts'
import type { StockQuery } from '#mock-api/inventory/stock-search.ts'
import { searchStock } from '#mock-api/inventory/stock-search.ts'
import { loadStockProducts, loadVisibleWarehouses } from '#mock-api/inventory/stock-view.ts'
import { loadIncoming } from '#mock-api/purchasing/incoming-stock.ts'
import type { WarehouseRecord } from '#mock-api/settings/warehouse-record.ts'

type BalanceByPlace = ReadonlyMap<string, StockBalance>

export class StockService {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async list(actor: Actor, query: StockQuery): Promise<StockPage> {
    actor.requirePermission('stock.read')
    const matches = searchStock(await this.loadLines(actor), query)
    const start = (query.page - 1) * query.page_size
    const items = matches.slice(start, start + query.page_size)

    return {
      items,
      total: matches.length,
      ...(actor.can('product.cost') && {
        value: matches.reduce((sum, { value = 0 }) => sum + value, 0),
      }),
    }
  }

  private async loadLines(actor: Actor): Promise<StockLine[]> {
    const canSeeCost = actor.can('product.cost')
    const warehouses = await loadVisibleWarehouses(this.database, actor)
    const stockProducts = await loadStockProducts(this.database)
    const products = await this.database.products.toArray()
    const stored = await this.database.stockBalances.toArray()
    const incoming = await loadIncoming(this.database)
    const reserved = await loadReserved(this.database)
    const balances: BalanceByPlace = new Map(
      stored.map((props) => [toPlace(props.warehouseId, props.productId), StockBalance.restore(props)]),
    )

    return warehouses
      .filter(({ kind, isActive }) => kind !== 'transit' && isActive)
      .flatMap((warehouse) =>
        products.flatMap((record) => {
          const product = stockProducts.get(record.id)
          const balance = balances.get(toPlace(warehouse.id, record.id))
          return product
            ? toLines(balance ?? StockBalance.empty(warehouse.id, record.id), {
                product,
                record,
                warehouse,
                canSeeCost,
                reserved: reserved.get(toPlace(warehouse.id, record.id)) ?? 0,
                incoming: incoming.get(toPlace(warehouse.id, record.id)) ?? 0,
              })
            : []
        }),
      )
  }
}

interface StockPlace {
  readonly product: StockProduct
  readonly record: ProductRecord
  readonly warehouse: WarehouseRecord
  readonly canSeeCost: boolean
  readonly reserved: number
  readonly incoming: number
}

function toLines(
  balance: StockBalance,
  { product, record, warehouse, canSeeCost, reserved, incoming }: StockPlace,
): StockLine[] {
  const { onHand, value } = balance.toProps()
  const isSellable = warehouse.kind === 'storage'
  if (onHand === 0 && !(isSellable && record.isSelling)) return []
  const available = isSellable ? onHand - reserved : 0
  const projected = available + incoming

  return [
    {
      id: toPlace(warehouse.id, product.id),
      product,
      warehouse: { id: warehouse.id, name: warehouse.name },
      on_hand: onHand,
      reserved,
      available,
      incoming,
      projected,
      is_low: isSellable && record.isSelling && projected <= record.reorderPoint,
      ...(canSeeCost && { average_cost: balance.averageCost, value }),
    },
  ]
}

function toPlace(warehouseId: string, productId: string): string {
  return `${warehouseId}/${productId}`
}
