import { z } from 'zod'

import type {
  Product,
  PurchaseOrder,
  PurchaseOrderRequest,
  VatCategory,
} from '@/shared/api/generated/types.gen'
import { isBlank, isDiscount, isPrice, isQuantity, toDiscount, toQuantity } from '@/shared/lib/quantity-text'
import type { OrderTotals } from '#kernel/pricing.ts'
import { priceLine, totalOrder } from '#kernel/pricing.ts'

const zUnit = z.object({ id: z.string(), name: z.string(), factor: z.number() })

const zLine = z.object({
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

export const zPurchaseOrderForm = z.object({
  supplier: z
    .object({ id: z.string(), name: z.string() })
    .nullable()
    .refine((supplier) => supplier !== null, { error: 'required' }),
  warehouse_id: z.string().min(1),
  expected_on: z.string(),
  note: z.string().max(500),
  lines: z.array(zLine).refine((lines) => lines.length > 0, { error: 'lines_required' }),
})

export type PurchaseOrderFormValues = z.input<typeof zPurchaseOrderForm>
export type PurchaseOrderFormLine = PurchaseOrderFormValues['lines'][number]

const EMPTY_FORM: PurchaseOrderFormValues = {
  supplier: null,
  warehouse_id: '',
  expected_on: '',
  note: '',
  lines: [],
}

export function toOrderFormValues(order: PurchaseOrder | undefined): PurchaseOrderFormValues {
  if (!order) return EMPTY_FORM
  return {
    supplier: order.supplier,
    warehouse_id: order.warehouse.id,
    expected_on: order.expected_on ?? '',
    note: order.note ?? '',
    lines: order.lines.map((line) => ({
      product_id: line.product.id,
      name: line.product.name,
      sku: line.product.sku,
      units: line.units.map(({ unit, factor }) => ({ ...unit, factor })),
      unit_id: line.unit.id,
      quantity: String(line.quantity),
      unit_price: String(line.unit_price ?? ''),
      discount: String(line.discount_percent ?? ''),
      vat_percent: line.vat_percent,
    })),
  }
}

export function toOrderRequest(values: PurchaseOrderFormValues): PurchaseOrderRequest {
  return {
    supplier_id: values.supplier?.id ?? '',
    warehouse_id: values.warehouse_id,
    expected_on: values.expected_on || null,
    note: isBlank(values.note) ? null : values.note.trim(),
    lines: values.lines.map((line) => ({
      product_id: line.product_id,
      unit_id: line.unit_id,
      quantity: toQuantity(line.quantity),
      unit_price: toQuantity(line.unit_price),
      discount_percent: toDiscount(line.discount),
    })),
  }
}

export function toNewLine(product: Product, vatPercent: number): PurchaseOrderFormLine {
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
    unit_price: String((product.purchase_price ?? 0) * factor),
    discount: '',
    vat_percent: vatPercent,
  }
}

export function changeUnit(line: PurchaseOrderFormLine, unitId: string): PurchaseOrderFormLine {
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

export function amountOf(line: PurchaseOrderFormLine): number | undefined {
  return isComplete(line) ? priceLine(toPriced(line)).amount : undefined
}

export function totalsOf(lines: readonly PurchaseOrderFormLine[]): OrderTotals {
  return totalOrder(lines.filter(isComplete).map(toPriced))
}

function factorOf({ units }: PurchaseOrderFormLine, unitId: string): number {
  return units.find(({ id }) => id === unitId)?.factor ?? 1
}

function isComplete({ quantity, unit_price, discount }: PurchaseOrderFormLine): boolean {
  return isQuantity(quantity) && isPrice(unit_price) && isDiscount(discount)
}

function toPriced(line: PurchaseOrderFormLine): Parameters<typeof totalOrder>[0][number] {
  return {
    quantity: toQuantity(line.quantity),
    unitPrice: toQuantity(line.unit_price),
    discountPercent: toDiscount(line.discount),
    vatPercent: line.vat_percent,
  }
}
