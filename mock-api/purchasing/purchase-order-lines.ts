import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import type { PlannedLine } from '#mock-api/documents/order-lines.ts'
import { listLineChanges } from '#mock-api/documents/order-lines.ts'

export interface PurchaseOrderPlan {
  readonly supplierId: string
  readonly warehouseId: string
  readonly expectedOn: string | null
  readonly note: string | null
  readonly lines: readonly PlannedLine[]
}

const COMPARED_FIELDS = ['supplierId', 'warehouseId', 'expectedOn', 'note'] as const

export function listPlanChanges(before: PurchaseOrderPlan, after: PurchaseOrderPlan): HistoryChange[] {
  return [
    ...COMPARED_FIELDS.map((field) => ({ field, from: before[field], to: after[field] })),
    ...listLineChanges(before.lines, after.lines),
  ].filter(({ from, to }) => from !== to)
}
