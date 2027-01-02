import { compareFields } from '#mock-api/documents/document-changes.ts'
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
  return [...compareFields(COMPARED_FIELDS, before, after), ...listLineChanges(before.lines, after.lines)]
}
