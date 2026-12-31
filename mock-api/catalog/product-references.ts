import type { ProductRecord } from '#mock-api/catalog/product-record.ts'
import type { Database } from '#mock-api/database.ts'
import type { NamedReference, Product } from '#mock-api/generated/types.gen.ts'
import { ValidationError } from '#mock-api/http/problem.ts'

interface Named {
  readonly id: string
  readonly name: string
  readonly isActive?: boolean
}

type NamedById = ReadonlyMap<string, Named>

export class ProductReferences {
  private readonly categories: NamedById
  private readonly units: NamedById
  private readonly vatCategories: NamedById

  private constructor(categories: NamedById, units: NamedById, vatCategories: NamedById) {
    this.categories = categories
    this.units = units
    this.vatCategories = vatCategories
  }

  static async load(database: Database): Promise<ProductReferences> {
    return new ProductReferences(
      byId(await database.categories.toArray()),
      byId(await database.units.toArray()),
      byId(await database.vatCategories.toArray()),
    )
  }

  requireAvailable(product: ProductRecord, previous: ProductRecord | undefined): void {
    const previousUnitIds = previous ? unitIdsOf(previous) : []
    const isKnown = {
      category_id: isAvailable(this.categories, product.categoryId, [previous?.categoryId]),
      base_unit_id: isAvailable(this.units, product.baseUnitId, previousUnitIds),
      vat_category_id: this.vatCategories.has(product.vatCategoryId),
      conversions: product.conversions.every(({ unitId }) =>
        isAvailable(this.units, unitId, previousUnitIds),
      ),
    }
    const errors = Object.entries(isKnown)
      .filter(([, isValid]) => !isValid)
      .map(([field]) => ({ field, code: 'not_available' }))
    if (errors.length > 0) throw new ValidationError(errors)
  }

  toProduct(product: ProductRecord, canSeeCost: boolean): Product {
    return {
      id: product.id,
      sku: product.sku,
      barcode: product.barcode,
      name: product.name,
      category: toReference(this.categories, product.categoryId),
      base_unit: toReference(this.units, product.baseUnitId),
      conversions: product.conversions.map(({ unitId, factor }) => ({
        unit: toReference(this.units, unitId),
        factor,
      })),
      vat_category: toReference(this.vatCategories, product.vatCategoryId),
      sale_price: product.salePrice,
      ...(canSeeCost && { purchase_price: product.purchasePrice }),
      reorder_point: product.reorderPoint,
      image: product.imageId ? { id: product.imageId, url: `/v1/product-images/${product.imageId}` } : null,
      status: product.isSelling ? 'selling' : 'stopped',
    }
  }
}

export function unitIdsOf({ baseUnitId, conversions }: ProductRecord): string[] {
  return [baseUnitId, ...conversions.map(({ unitId }) => unitId)]
}

function isAvailable(records: NamedById, id: string, keptIds: readonly (string | undefined)[]): boolean {
  const record = records.get(id)
  return record !== undefined && (record.isActive !== false || keptIds.includes(id))
}

function toReference(records: NamedById, id: string): NamedReference {
  const record = records.get(id)
  if (!record) throw new Error(`A product names the missing record ${id}`)
  return { id, name: record.name }
}

function byId(records: readonly Named[]): NamedById {
  return new Map(records.map((record) => [record.id, record]))
}
