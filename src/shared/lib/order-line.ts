import { z } from 'zod'

import type { OrderTotals, Product, StockProduct, VatCategory } from '@/shared/api/generated/types.gen'
import { isDiscount, isPrice, isQuantity, toDiscount, toQuantity } from '@/shared/lib/quantity-text'
import { priceLine, totalOrder } from '#kernel/pricing.ts'

interface StoredOrderLine {
  readonly product: StockProduct
  readonly units: readonly {
    readonly unit: { readonly id: string; readonly name: string }
    readonly factor: number
  }[]
  readonly unit: { readonly id: string }
  readonly quantity: number
  readonly unit_price?: number
  readonly discount_percent?: number
  readonly vat_percent: number
}

const zUnit = z.object({ id: z.string(), name: z.string(), factor: z.number() })

export const zOrderLine = z.object({
  product_id: z.string(),
  name: z.string(),
  sku: z.string(),
  units: z.array(zUnit),
  unit_id: z.string(),
  quantity: z.string().refine((text) => isQuantity(text) && toQuantity(text) > 0, 'invalid'),
  unit_price: z.string().refine(isPrice, 'invalid'),
  discount: z.string().refine(isDiscount, 'invalid'),
  vat_percent: z.number(),
})

export type OrderFormLine = z.input<typeof zOrderLine>

export function toFormLine(line: StoredOrderLine): OrderFormLine {
  return {
    product_id: line.product.id,
    name: line.product.name,
    sku: line.product.sku,
    units: line.units.map(({ unit, factor }) => ({ ...unit, factor })),
    unit_id: line.unit.id,
    quantity: String(line.quantity),
    unit_price: String(line.unit_price ?? ''),
    discount: String(line.discount_percent ?? ''),
    vat_percent: line.vat_percent,
  }
}

export function toNewLine(product: Product, basePrice: number, vatPercent: number): OrderFormLine {
  const units = [
    { ...product.base_unit, factor: 1 },
    ...product.conversions.map(({ unit, factor }) => ({ ...unit, factor })),
  ]
  const { id, factor } = units[1] ?? { ...product.base_unit, factor: 1 }
  return {
    product_id: product.id,
    name: product.name,
    sku: product.sku,
    units,
    unit_id: id,
    quantity: '',
    unit_price: String(basePrice * factor),
    discount: '',
    vat_percent: vatPercent,
  }
}

export function changeUnit(line: OrderFormLine, unitId: string): OrderFormLine {
  const price = (toQuantity(line.unit_price) * factorOf(line, unitId)) / factorOf(line, line.unit_id)
  return {
    ...line,
    unit_id: unitId,
    unit_price: isPrice(line.unit_price) ? String(Math.round(price)) : line.unit_price,
  }
}

export function vatPercentOn(
  categories: readonly VatCategory[],
  categoryId: string,
  day: string,
): number | undefined {
  const rates = categories.find(({ id }) => id === categoryId)?.rates ?? []
  return rates.find(({ valid_from, valid_to }) => valid_from <= day && (valid_to ?? day) >= day)?.percent
}

export function amountOf(line: OrderFormLine): number | undefined {
  return isComplete(line) ? priceLine(toPriced(line)).amount : undefined
}

export function baseQuantityOf(line: OrderFormLine): number {
  return isQuantity(line.quantity) ? toQuantity(line.quantity) * factorOf(line, line.unit_id) : 0
}

export function totalsOf(lines: readonly OrderFormLine[]): OrderTotals {
  const { net, vat, total, vatByRate } = totalOrder(lines.filter(isComplete).map(toPriced))
  return {
    net: net.amount,
    vat: vat.amount,
    total: total.amount,
    vat_by_rate: vatByRate.map((rate) => ({
      percent: rate.percent,
      base: rate.base.amount,
      vat: rate.vat.amount,
    })),
  }
}

function factorOf({ units }: OrderFormLine, unitId: string): number {
  return units.find(({ id }) => id === unitId)?.factor ?? 1
}

function isComplete({ quantity, unit_price, discount }: OrderFormLine): boolean {
  return isQuantity(quantity) && isPrice(unit_price) && isDiscount(discount)
}

function toPriced(line: OrderFormLine): Parameters<typeof totalOrder>[0][number] {
  return {
    quantity: toQuantity(line.quantity),
    unitPrice: toQuantity(line.unit_price),
    discountPercent: toDiscount(line.discount),
    vatPercent: line.vat_percent,
  }
}
