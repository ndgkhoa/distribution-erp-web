import { toOptionalText } from '#kernel/optional-text.ts'
import type { ProductRecord } from '#mock-api/catalog/product-record.ts'
import type { Database } from '#mock-api/database.ts'
import type { PurchaseOrderRequest, PurchaseOrderRequestLine } from '#mock-api/generated/types.gen.ts'
import { ValidationError } from '#mock-api/http/problem.ts'
import type { PurchaseOrderPlan } from '#mock-api/purchasing/purchase-order-lines.ts'
import type { VatRateRecord } from '#mock-api/settings/vat-record.ts'

const NOT_AVAILABLE = 'not_available'

export async function planOrder(
  database: Database,
  request: PurchaseOrderRequest,
  orderedOn: string,
): Promise<PurchaseOrderPlan> {
  const supplier = await database.partners.get(request.supplier_id)
  const warehouse = await database.warehouses.get(request.warehouse_id)
  if (!supplier?.isActive || !supplier.roles.includes('supplier')) throw invalid('supplier_id')
  if (!warehouse?.isActive || warehouse.kind !== 'storage') throw invalid('warehouse_id')

  const products = new Map((await database.products.toArray()).map((product) => [product.id, product]))
  const rates = (await database.vatRates.toArray()).filter((rate) => isValidOn(rate, orderedOn))
  return {
    supplierId: supplier.id,
    warehouseId: warehouse.id,
    expectedOn: request.expected_on,
    note: toOptionalText(request.note),
    lines: request.lines.map((line, index) =>
      planLine(line, { index, product: products.get(line.product_id), rates }),
    ),
  }
}

interface LineContext {
  readonly index: number
  readonly product: ProductRecord | undefined
  readonly rates: readonly VatRateRecord[]
}

function planLine(
  line: PurchaseOrderRequestLine,
  { index, product, rates }: LineContext,
): PurchaseOrderPlan['lines'][number] {
  if (!product?.isSelling) throw invalid(`lines[${index}].product_id`)
  const factor =
    line.unit_id === product.baseUnitId
      ? 1
      : product.conversions.find(({ unitId }) => unitId === line.unit_id)?.factor
  if (!factor) throw invalid(`lines[${index}].unit_id`)
  const rate = rates.find(({ categoryId }) => categoryId === product.vatCategoryId)
  if (!rate) throw invalid(`lines[${index}].product_id`, 'vat_rate_missing')

  return {
    productId: product.id,
    unitId: line.unit_id,
    factor,
    quantity: line.quantity,
    unitPrice: line.unit_price,
    discountPercent: line.discount_percent,
    vatPercent: rate.percent,
  }
}

function isValidOn({ validFrom, validTo }: VatRateRecord, day: string): boolean {
  return validFrom <= day && (validTo === null || day <= validTo)
}

function invalid(field: string, code = NOT_AVAILABLE): ValidationError {
  return new ValidationError([{ field, code }])
}
