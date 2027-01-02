import { DomainError } from '#kernel/domain-error.ts'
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
  readonly day: string
  readonly priceOf: (line: Line, product: ProductRecord, factor: number) => number
}

export async function planOrderLines<Line extends RequestedLine>(
  database: Database,
  lines: readonly Line[],
  { day, priceOf }: PlanningRules<Line>,
): Promise<PlannedLine[]> {
  const products = new Map((await database.products.toArray()).map((product) => [product.id, product]))
  const percents = await loadPercentsByCategory(database, day)
  return lines.map((line, index) => {
    const product = products.get(line.product_id)
    if (!product?.isSelling) throw refuseField(`lines[${index}].product_id`)
    const factor = findFactor(product, line.unit_id)
    if (!factor) throw refuseField(`lines[${index}].unit_id`)
    const vatPercent = percents.get(product.vatCategoryId)
    if (vatPercent === undefined) throw refuseField(`lines[${index}].product_id`, 'vat_rate_missing')

    return {
      productId: product.id,
      unitId: line.unit_id,
      factor,
      quantity: line.quantity,
      unitPrice: priceOf(line, product, factor),
      discountPercent: line.discount_percent,
      vatPercent,
    }
  })
}

export async function loadVatPercents(
  database: Database,
  lines: readonly PlannedLine[],
  day: string,
): Promise<Map<string, number>> {
  const productIds = new Set(lines.map(({ productId }) => productId))
  const products = (await database.products.toArray()).filter(({ id }) => productIds.has(id))
  const stopped = products.filter(({ isSelling }) => !isSelling)
  if (stopped.length > 0) {
    throw new DomainError('product_stopped', { product_ids: stopped.map(({ id }) => id) })
  }
  const percents = await loadPercentsByCategory(database, day)
  return new Map(
    products.map(({ id, vatCategoryId }) => {
      const percent = percents.get(vatCategoryId)
      if (percent === undefined) throw new DomainError('vat_rate_missing', { product_ids: [id] })
      return [id, percent]
    }),
  )
}

export function refuseField(field: string, code = 'not_available'): ValidationError {
  return new ValidationError([{ field, code }])
}

async function loadPercentsByCategory(database: Database, day: string): Promise<Map<string, number>> {
  const rates = (await database.vatRates.toArray()).filter((rate) => isValidOn(rate, day))
  return new Map(rates.map(({ categoryId, percent }) => [categoryId, percent]))
}

function findFactor({ baseUnitId, conversions }: ProductRecord, wantedId: string): number | undefined {
  if (wantedId === baseUnitId) return 1
  return conversions.find(({ unitId }) => unitId === wantedId)?.factor
}

function isValidOn({ validFrom, validTo }: VatRateRecord, day: string): boolean {
  return validFrom <= day && (validTo === null || day <= validTo)
}
