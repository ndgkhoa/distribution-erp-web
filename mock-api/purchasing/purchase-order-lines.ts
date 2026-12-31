import { DomainError } from '#kernel/domain-error.ts'
import { priceLine, totalOrder } from '#kernel/pricing.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'

interface PlannedLine {
  readonly productId: string
  readonly unitId: string
  readonly factor: number
  readonly quantity: number
  readonly unitPrice: number
  readonly discountPercent: number
  readonly vatPercent: number
}

export interface PurchaseOrderLine extends PlannedLine {
  readonly receivedQty: number
}

export interface PurchaseOrderPlan {
  readonly supplierId: string
  readonly warehouseId: string
  readonly expectedOn: string | null
  readonly note: string | null
  readonly lines: readonly PlannedLine[]
}

const COMPARED_FIELDS = ['supplierId', 'warehouseId', 'expectedOn', 'note'] as const

export function orderedQty({ quantity, factor }: PlannedLine): number {
  return quantity * factor
}

export function openQty(line: PurchaseOrderLine): number {
  return orderedQty(line) - line.receivedQty
}

export function toOpenLines(lines: readonly PlannedLine[]): PurchaseOrderLine[] {
  if (new Set(lines.map(({ productId }) => productId)).size !== lines.length) {
    throw new DomainError('product_repeated')
  }
  return lines.map((line) => ({ ...line, receivedQty: 0 }))
}

export function changeReceived(
  lines: readonly PurchaseOrderLine[],
  changes: readonly { readonly productId: string; readonly quantity: number }[],
): PurchaseOrderLine[] {
  const quantities = new Map(changes.map(({ productId, quantity }) => [productId, quantity]))
  for (const productId of quantities.keys()) {
    if (!lines.some((line) => line.productId === productId)) {
      throw new DomainError('line_not_found', { productId })
    }
  }
  return lines.map((line) => {
    const { productId, receivedQty } = line
    const quantity = quantities.get(productId) ?? 0
    if (quantity > openQty(line)) throw new DomainError('over_receipt', { productId, open: openQty(line) })
    if (receivedQty + quantity < 0) throw new DomainError('invalid_quantity', { productId })
    return { ...line, receivedQty: receivedQty + quantity }
  })
}

export function valueReceived(
  lines: readonly PurchaseOrderLine[],
  received: readonly { readonly productId: string; readonly quantity: number }[],
): Map<string, number> {
  return new Map(
    received.flatMap(({ productId, quantity }) => {
      const line = lines.find((candidate) => candidate.productId === productId)
      if (!line) return []
      const amount = priceLine(line)
      const before = amount.share(line.receivedQty, orderedQty(line)).amount
      const after = amount.share(line.receivedQty + quantity, orderedQty(line)).amount
      return [[productId, after - before] as const]
    }),
  )
}

export function listPlanChanges(before: PurchaseOrderPlan, after: PurchaseOrderPlan): HistoryChange[] {
  const ordered = [before, after].map(
    ({ lines }) => new Map(lines.map((line) => [line.productId, orderedQty(line)])),
  )
  const productIds = new Set(ordered.flatMap((quantities) => [...quantities.keys()]))
  const [earlier, later] = ordered
  const changes: HistoryChange[] = [
    ...COMPARED_FIELDS.map((field) => ({ field, from: before[field], to: after[field] })),
    ...[...productIds].map((productId) => ({
      field: productId,
      from: earlier?.get(productId) ?? null,
      to: later?.get(productId) ?? null,
    })),
    {
      field: 'total',
      from: totalOrder(before.lines).total.amount,
      to: totalOrder(after.lines).total.amount,
    },
  ]
  return changes.filter(({ from, to }) => from !== to)
}
