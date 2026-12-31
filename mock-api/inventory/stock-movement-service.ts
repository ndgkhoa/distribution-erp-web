import type { z } from 'zod'

import { isWithin, toLocalDate } from '#kernel/local-date.ts'
import { toSearchText } from '#kernel/search-text.ts'
import type { Database } from '#mock-api/database.ts'
import type { StockMovement, StockMovementPage } from '#mock-api/generated/types.gen.ts'
import type { zListStockMovementsQuery } from '#mock-api/generated/zod.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { StockMovementRecord } from '#mock-api/inventory/stock-movement-record.ts'
import { loadStockProducts, loadVisibleWarehouses } from '#mock-api/inventory/stock-view.ts'

type MovementQuery = z.output<typeof zListStockMovementsQuery>

export class StockMovementService {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async list(actor: Actor, query: MovementQuery): Promise<StockMovementPage> {
    actor.requirePermission('stock.read')
    const movements = await this.loadMovements(actor)
    const matches = movements.filter((movement) => isMatch(movement, query))
    const start = (query.page - 1) * query.page_size
    return { items: matches.slice(start, start + query.page_size), total: matches.length }
  }

  private async loadMovements(actor: Actor): Promise<StockMovement[]> {
    const warehouses = new Map(
      (await loadVisibleWarehouses(this.database, actor)).map(({ id, name }) => [id, { id, name }]),
    )
    const users = new Map((await this.database.users.toArray()).map(({ id, fullName }) => [id, fullName]))
    const products = await loadStockProducts(this.database)
    const records = await this.database.stockMovements.toArray()

    return records.toSorted(byLatest).flatMap((record) => {
      const warehouse = warehouses.get(record.warehouseId)
      const product = products.get(record.productId)
      if (!warehouse || !product) return []
      return [
        {
          ...toFigures(record, actor.can('product.cost')),
          product,
          warehouse,
          created_by: { id: record.actorId, name: users.get(record.actorId) ?? '' },
        },
      ]
    })
  }
}

type MovementFigures = Omit<StockMovement, 'product' | 'warehouse' | 'created_by'>

function toFigures(record: StockMovementRecord, canSeeCost: boolean): MovementFigures {
  return {
    id: String(record.id),
    at: record.at,
    document_type: record.documentType,
    document_id: record.documentId,
    document_number: record.documentNumber,
    quantity: record.quantity,
    on_hand_after: record.onHandAfter,
    is_reversal: record.isReversal,
    ...(canSeeCost && { value: record.value }),
  }
}

function isMatch(movement: StockMovement, query: MovementQuery): boolean {
  const { product, document_number, document_type, warehouse } = movement
  const searchText = toSearchText(`${product.name} ${product.sku} ${document_number}`)
  return (
    searchText.includes(toSearchText(query.q ?? '')) &&
    (!query.warehouse_id || warehouse.id === query.warehouse_id) &&
    (!query.document_type || document_type === query.document_type) &&
    isWithin(toLocalDate(new Date(movement.at)), query)
  )
}

function byLatest(first: StockMovementRecord, second: StockMovementRecord): number {
  return second.at.localeCompare(first.at) || second.id - first.id
}
