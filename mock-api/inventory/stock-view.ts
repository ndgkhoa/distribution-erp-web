import type { ProductRecord } from '#mock-api/catalog/product-record.ts'
import type { Database } from '#mock-api/database.ts'
import type { StockProduct } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { WarehouseRecord } from '#mock-api/settings/warehouse-record.ts'

export async function loadVisibleWarehouses(database: Database, actor: Actor): Promise<WarehouseRecord[]> {
  const warehouses = await database.warehouses.toArray()
  const quarantineIds = warehouses
    .filter(({ id }) => actor.worksIn(id))
    .map(({ quarantineId }) => quarantineId)
  return warehouses.filter(({ id }) => actor.worksIn(id) || quarantineIds.includes(id))
}

export async function loadStockProducts(database: Database): Promise<Map<string, StockProduct>> {
  const units = new Map((await database.units.toArray()).map(({ id, name }) => [id, name]))
  const products = await database.products.toArray()
  return new Map(products.map((product) => [product.id, toStockProduct(product, units)]))
}

function toStockProduct(product: ProductRecord, units: ReadonlyMap<string, string>): StockProduct {
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    unit: units.get(product.baseUnitId) ?? '',
    reorder_point: product.reorderPoint,
  }
}
