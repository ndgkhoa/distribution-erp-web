import Big from 'big.js'

import { DomainError } from '#kernel/domain-error.ts'
import { priceLine, totalOrder } from '#kernel/pricing.ts'
import { compareFields, compareLines } from '#mock-api/documents/document-changes.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'

export interface PlannedLine {
  readonly productId: string
  readonly unitId: string
  readonly factor: number
  readonly quantity: number
  readonly unitPrice: number
  readonly discountPercent: number
  readonly vatPercent: number
}

export interface OrderLine extends PlannedLine {
  readonly doneQty: number
}

export interface ProductQuantity {
  readonly productId: string
  readonly quantity: number
}

interface OpenOrder {
  readonly warehouseId: string
  readonly lines: readonly OrderLine[]
}

export type OrderProgress = 'none' | 'partial' | 'full'

interface LineAttribute {
  readonly attribute: NonNullable<HistoryChange['attribute']>
  readonly read: (line: PlannedLine) => string | number
}

const LINE_ATTRIBUTES: readonly LineAttribute[] = [
  { attribute: 'unit', read: ({ unitId }) => unitId },
  { attribute: 'unit_price', read: ({ unitPrice }) => unitPrice },
  { attribute: 'discount_percent', read: ({ discountPercent }) => discountPercent },
  { attribute: 'vat_percent', read: ({ vatPercent }) => vatPercent },
]

export function orderedQty({ quantity, factor }: PlannedLine): number {
  return quantity * factor
}

export function openQty(line: OrderLine): number {
  return orderedQty(line) - line.doneQty
}

export function shareAmount(line: OrderLine, quantity: number, alreadyShared: number): number {
  const net = priceLine(line)
  if (quantity === openQty(line)) return net.amount - alreadyShared
  return net.times(new Big(quantity).div(orderedQty(line))).amount
}

export function progressOf(lines: readonly OrderLine[]): OrderProgress {
  if (lines.every(({ doneQty }) => doneQty === 0)) return 'none'
  return lines.every((line) => openQty(line) === 0) ? 'full' : 'partial'
}

export function toOpenLines(lines: readonly PlannedLine[]): OrderLine[] {
  if (new Set(lines.map(({ productId }) => productId)).size !== lines.length) {
    throw new DomainError('product_repeated')
  }
  return lines.map((line) => ({ ...line, doneQty: 0 }))
}

export function changeDone(
  lines: readonly OrderLine[],
  changes: readonly ProductQuantity[],
  excessCode: string,
): OrderLine[] {
  const quantities = new Map(changes.map(({ productId, quantity }) => [productId, quantity]))
  for (const productId of quantities.keys()) {
    if (!lines.some((line) => line.productId === productId)) {
      throw new DomainError('line_not_found', { productId })
    }
  }
  return lines.map((line) => {
    const { productId, doneQty } = line
    const quantity = quantities.get(productId) ?? 0
    if (quantity > openQty(line)) throw new DomainError(excessCode, { productId, open: openQty(line) })
    if (doneQty + quantity < 0) throw new DomainError('invalid_quantity', { productId })
    return { ...line, doneQty: doneQty + quantity }
  })
}

export function undo(changes: readonly ProductQuantity[]): ProductQuantity[] {
  return changes.map(({ productId, quantity }) => ({ productId, quantity: -quantity }))
}

export function applyVat(lines: readonly OrderLine[], percents: ReadonlyMap<string, number>): OrderLine[] {
  return lines.map((line) => ({ ...line, vatPercent: percents.get(line.productId) ?? line.vatPercent }))
}

export function listLineChanges(
  before: readonly PlannedLine[],
  after: readonly PlannedLine[],
): HistoryChange[] {
  const keptBefore = pickLines(before, after)
  const keptAfter = pickLines(after, before)
  return [
    ...compareLines(mapLines(before, orderedQty), mapLines(after, orderedQty)),
    ...LINE_ATTRIBUTES.flatMap(({ attribute, read }) =>
      compareLines(mapLines(keptBefore, read), mapLines(keptAfter, read), attribute),
    ),
    ...compareFields(
      ['total'],
      { total: totalOrder(before).total.amount },
      { total: totalOrder(after).total.amount },
    ),
  ]
}

export function sumOpenByPlace(orders: readonly OpenOrder[]): Map<string, number> {
  const quantities = new Map<string, number>()
  for (const { warehouseId, lines } of orders) {
    for (const line of lines) {
      const place = `${warehouseId}/${line.productId}`
      quantities.set(place, (quantities.get(place) ?? 0) + openQty(line))
    }
  }
  return quantities
}

function pickLines(lines: readonly PlannedLine[], others: readonly PlannedLine[]): PlannedLine[] {
  const ids = new Set(others.map(({ productId }) => productId))
  return lines.filter(({ productId }) => ids.has(productId))
}

function mapLines<Value>(
  lines: readonly PlannedLine[],
  read: (line: PlannedLine) => Value,
): Map<string, Value> {
  return new Map(lines.map((line) => [line.productId, read(line)]))
}
