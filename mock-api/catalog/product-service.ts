import { DomainError } from '#kernel/domain-error.ts'
import type { ProductRecord } from '#mock-api/catalog/product-record.ts'
import { ProductReferences, unitIdsOf } from '#mock-api/catalog/product-references.ts'
import type { ProductQuery } from '#mock-api/catalog/product-search.ts'
import { searchProducts } from '#mock-api/catalog/product-search.ts'
import type { Database } from '#mock-api/database.ts'
import type {
  CreateProductRequest,
  Product,
  ProductPage,
  UpdateProductRequest,
} from '#mock-api/generated/types.gen.ts'
import { ValidationError } from '#mock-api/http/problem.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { isNamedInStock } from '#mock-api/inventory/stock-usage.ts'
import { isConversionLost, isProductOrdered } from '#mock-api/purchasing/purchase-usage.ts'

export class ProductService {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async list(actor: Actor, query: ProductQuery): Promise<ProductPage> {
    actor.requirePermission('product.read')
    const references = await ProductReferences.load(this.database)
    const matches = searchProducts(await this.database.products.toArray(), query)
    const start = (query.page - 1) * query.page_size

    return {
      items: matches
        .slice(start, start + query.page_size)
        .map((product) => references.toProduct(product, actor.can('product.cost'))),
      total: matches.length,
    }
  }

  async get(actor: Actor, id: string): Promise<Product> {
    actor.requirePermission('product.read')
    const references = await ProductReferences.load(this.database)
    return references.toProduct(await this.load(id), actor.can('product.cost'))
  }

  async create(actor: Actor, request: CreateProductRequest): Promise<Product> {
    actor.requirePermission('product.write')
    const product = applyRequest({ id: crypto.randomUUID(), isSelling: true }, request)
    return this.database.transact(() => this.save(actor, product))
  }

  async update(actor: Actor, id: string, changes: UpdateProductRequest): Promise<Product> {
    actor.requirePermission('product.write')

    return this.database.transact(async () => {
      const product = await this.load(id)
      const { status, ...fields } = changes
      const isSelling = status ? status === 'selling' : product.isSelling
      const changed = applyRequest({ id, isSelling }, { ...toRequest(product), ...fields })
      if (changed.baseUnitId !== product.baseUnitId && (await this.isInUse(id))) {
        throw new ValidationError([{ field: 'base_unit_id', code: 'unit_in_use' }])
      }
      if (await isConversionLost(this.database, changed)) {
        throw new ValidationError([{ field: 'conversions', code: 'conversion_in_use' }])
      }
      return this.save(actor, changed, product)
    })
  }

  async delete(actor: Actor, id: string): Promise<void> {
    actor.requirePermission('product.write')

    await this.database.transact(async () => {
      await this.load(id)
      if (await this.isInUse(id)) throw new DomainError('record_in_use')
      await this.database.products.delete(id)
    })
  }

  private async isInUse(id: string): Promise<boolean> {
    return (await isNamedInStock(this.database, id)) || (await isProductOrdered(this.database, id))
  }

  private async load(id: string): Promise<ProductRecord> {
    const product = await this.database.products.get(id)
    if (!product) throw new DomainError('not_found')
    return product
  }

  private async save(actor: Actor, product: ProductRecord, previous?: ProductRecord): Promise<Product> {
    const references = await ProductReferences.load(this.database)
    references.requireAvailable(product, previous)
    requireDistinctUnits(product)
    await this.requireUniqueCodes(product)
    if (product.imageId && !(await this.database.productImages.get(product.imageId))) {
      throw new ValidationError([{ field: 'image_id', code: 'not_available' }])
    }

    await this.database.products.put(product)
    return references.toProduct(product, actor.can('product.cost'))
  }

  private async requireUniqueCodes({ id, sku, barcode }: ProductRecord): Promise<void> {
    const others = (await this.database.products.toArray()).filter((product) => product.id !== id)
    const errors = [
      ...(others.some((other) => other.sku === sku) ? [{ field: 'sku', code: 'already_used' }] : []),
      ...(barcode && others.some((other) => other.barcode === barcode)
        ? [{ field: 'barcode', code: 'already_used' }]
        : []),
    ]
    if (errors.length > 0) throw new ValidationError(errors)
  }
}

function requireDistinctUnits(product: ProductRecord): void {
  const unitIds = unitIdsOf(product)
  if (new Set(unitIds).size < unitIds.length) {
    throw new ValidationError([{ field: 'conversions', code: 'unit_repeated' }])
  }
}

function applyRequest(
  { id, isSelling }: Pick<ProductRecord, 'id' | 'isSelling'>,
  request: CreateProductRequest,
): ProductRecord {
  return {
    id,
    isSelling,
    sku: request.sku,
    barcode: request.barcode,
    name: request.name.trim(),
    categoryId: request.category_id,
    baseUnitId: request.base_unit_id,
    conversions: request.conversions.map(({ unit_id, factor }) => ({ unitId: unit_id, factor })),
    vatCategoryId: request.vat_category_id,
    salePrice: request.sale_price,
    purchasePrice: request.purchase_price,
    reorderPoint: request.reorder_point,
    imageId: request.image_id,
  }
}

function toRequest(product: ProductRecord): CreateProductRequest {
  return {
    sku: product.sku,
    barcode: product.barcode,
    name: product.name,
    category_id: product.categoryId,
    base_unit_id: product.baseUnitId,
    conversions: product.conversions.map(({ unitId, factor }) => ({ unit_id: unitId, factor })),
    vat_category_id: product.vatCategoryId,
    sale_price: product.salePrice,
    purchase_price: product.purchasePrice,
    reorder_point: product.reorderPoint,
    image_id: product.imageId,
  }
}
