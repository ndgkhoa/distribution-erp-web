import { priceLine } from '#kernel/pricing.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import type { OrderLine, PlannedLine, ProductQuantity } from '#mock-api/documents/order-lines.ts'
import { listLineChanges, orderedQty } from '#mock-api/documents/order-lines.ts'

export interface PurchaseOrderPlan {
  readonly supplierId: string
  readonly warehouseId: string
  readonly expectedOn: string | null
  readonly note: string | null
  readonly lines: readonly PlannedLine[]
}

const COMPARED_FIELDS = ['supplierId', 'warehouseId', 'expectedOn', 'note'] as const

export function valueReceived(
  lines: readonly OrderLine[],
  received: readonly ProductQuantity[],
): Map<string, number> {
  return new Map(
    received.flatMap(({ productId, quantity }) => {
      const line = lines.find((candidate) => candidate.productId === productId)
      if (!line) return []
      const amount = priceLine(line)
      const before = amount.share(line.doneQty, orderedQty(line)).amount
      const after = amount.share(line.doneQty + quantity, orderedQty(line)).amount
      return [[productId, after - before] as const]
    }),
  )
}

export function listPlanChanges(before: PurchaseOrderPlan, after: PurchaseOrderPlan): HistoryChange[] {
  return [
    ...COMPARED_FIELDS.map((field) => ({ field, from: before[field], to: after[field] })),
    ...listLineChanges(before.lines, after.lines),
  ].filter(({ from, to }) => from !== to)
}
