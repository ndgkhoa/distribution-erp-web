import type { ProductRecord } from '#mock-api/catalog/product-record.ts'
import type { Database } from '#mock-api/database.ts'
import type { PlannedLine } from '#mock-api/documents/order-lines.ts'
import { ValidationError } from '#mock-api/http/problem.ts'
import type { VatRateRecord } from '#mock-api/settings/vat-record.ts'

interface RequestedLine {
  readonly product_id: string
  readonly unit_id: string
  readonly quantity: number
  readonly discount_percent: number
}

interface PlanningRules<Line> {
  readonly orderedOn: string
  readonly priceOf: (line: Line, product: ProductRecord, factor: number) => number
}

export async function planOrderLines<Line extends RequestedLine>(
  database: Database,
  lines: readonly Line[],
  { orderedOn, priceOf }: PlanningRules<Line>,
): Promise<PlannedLine[]> {
  const products = new Map((await database.products.toArray()).map((product) => [product.id, product]))
  const rates = (await database.vatRates.toArray()).filter((rate) => isValidOn(rate, orderedOn))
  return lines.map((line, index) => {
    const product = products.get(line.product_id)
    if (!product?.isSelling) throw refuseField(`lines[${index}].product_id`)
    const factor = findFactor(product, line.unit_id)
    if (!factor) throw refuseField(`lines[${index}].unit_id`)
    const rate = rates.find(({ categoryId }) => categoryId === product.vatCategoryId)
    if (!rate) throw refuseField(`lines[${index}].product_id`, 'vat_rate_missing')

    return {
      productId: product.id,
      unitId: line.unit_id,
      factor,
      quantity: line.quantity,
      unitPrice: priceOf(line, product, factor),
      discountPercent: line.discount_percent,
      vatPercent: rate.percent,
    }
  })
}

export function refuseField(field: string, code = 'not_available'): ValidationError {
  return new ValidationError([{ field, code }])
}

function findFactor({ baseUnitId, conversions }: ProductRecord, wantedId: string): number | undefined {
  if (wantedId === baseUnitId) return 1
  return conversions.find(({ unitId }) => unitId === wantedId)?.factor
}

function isValidOn({ validFrom, validTo }: VatRateRecord, day: string): boolean {
  return validFrom <= day && (validTo === null || day <= validTo)
}
