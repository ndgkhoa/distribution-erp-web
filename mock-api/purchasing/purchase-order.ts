import { DomainError } from '#kernel/domain-error.ts'
import type { OrderTotals } from '#kernel/pricing.ts'
import { totalOrder } from '#kernel/pricing.ts'
import type { Transitions } from '#kernel/state-machine.ts'
import { assertTransition } from '#kernel/state-machine.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import type { OrderLine, OrderProgress, ProductQuantity } from '#mock-api/documents/order-lines.ts'
import {
  applyVat,
  changeDone,
  listLineChanges,
  progressOf,
  toOpenLines,
  undo,
} from '#mock-api/documents/order-lines.ts'
import type { PurchaseOrderPlan } from '#mock-api/purchasing/purchase-order-lines.ts'
import { listPlanChanges } from '#mock-api/purchasing/purchase-order-lines.ts'

export type PurchaseOrderStatus =
  'draft' | 'pending_approval' | 'approved' | 'completed' | 'closed' | 'cancelled'

interface PurchaseOrderOrigin {
  readonly id: string
  readonly number: string
  readonly orderedOn: string
  readonly createdBy: string
  readonly createdAt: string
}

export interface PurchaseOrderProps extends PurchaseOrderOrigin, Omit<PurchaseOrderPlan, 'lines'> {
  readonly version: number
  readonly status: PurchaseOrderStatus
  readonly preparerIds: readonly string[]
  readonly lines: readonly OrderLine[]
}

const TRANSITIONS: Transitions<PurchaseOrderStatus> = {
  draft: ['pending_approval', 'cancelled'],
  pending_approval: ['approved', 'draft', 'cancelled'],
  approved: ['completed', 'closed', 'cancelled'],
  completed: ['approved'],
  closed: [],
  cancelled: [],
}

export class PurchaseOrder {
  private props: PurchaseOrderProps

  private constructor(props: PurchaseOrderProps) {
    this.props = props
  }

  static create(origin: PurchaseOrderOrigin, plan: PurchaseOrderPlan): PurchaseOrder {
    return new PurchaseOrder({
      ...origin,
      ...plan,
      lines: toOpenLines(plan.lines),
      version: 1,
      status: 'draft',
      preparerIds: [origin.createdBy],
    })
  }

  static restore(props: PurchaseOrderProps): PurchaseOrder {
    return new PurchaseOrder(props)
  }

  get totals(): OrderTotals {
    return totalOrder(this.props.lines)
  }

  get receiptStatus(): OrderProgress {
    return progressOf(this.props.lines)
  }

  edit(plan: PurchaseOrderPlan, editorId: string): HistoryChange[] {
    this.assertStatus('draft')
    const before = this.props
    this.change({ ...plan, lines: toOpenLines(plan.lines), preparerIds: this.withPreparer(editorId) })
    return listPlanChanges(before, this.props)
  }

  renewVat(percents: ReadonlyMap<string, number>): HistoryChange[] {
    this.assertStatus('draft')
    const lines = applyVat(this.props.lines, percents)
    const changes = listLineChanges(this.props.lines, lines)
    if (changes.length > 0) this.change({ lines })
    return changes
  }

  submit(submitterId: string, approvalThreshold: number): void {
    if (this.props.lines.length === 0) throw new DomainError('order_has_no_lines')
    this.moveTo('pending_approval', { preparerIds: this.withPreparer(submitterId) })
    if (this.totals.total.amount < approvalThreshold) this.moveTo('approved')
  }

  approve(approverId: string): void {
    if (this.isPreparedBy(approverId)) throw new DomainError('self_approval_forbidden')
    this.assertStatus('pending_approval')
    this.moveTo('approved')
  }

  reject(): void {
    this.assertStatus('pending_approval')
    this.moveTo('draft')
  }

  cancel(): void {
    if (this.receiptStatus !== 'none') throw new DomainError('already_received')
    this.moveTo('cancelled')
  }

  close(): void {
    this.moveTo('closed')
  }

  receive(received: readonly ProductQuantity[]): void {
    this.assertStatus('approved')
    this.change({ lines: changeDone(this.props.lines, received, 'over_receipt') })
    if (this.receiptStatus === 'full') this.moveTo('completed')
  }

  takeBack(received: readonly ProductQuantity[]): void {
    this.change({ lines: changeDone(this.props.lines, undo(received), 'over_receipt') })
    if (this.props.status === 'completed' && this.receiptStatus !== 'full') this.moveTo('approved')
  }

  isPreparedBy(userId: string): boolean {
    return this.props.preparerIds.includes(userId)
  }

  toProps(): PurchaseOrderProps {
    return this.props
  }

  private withPreparer(userId: string): string[] {
    return [...new Set([...this.props.preparerIds, userId])]
  }

  private assertStatus(status: PurchaseOrderStatus): void {
    if (this.props.status !== status) throw new DomainError('invalid_state', { from: this.props.status })
  }

  private moveTo(status: PurchaseOrderStatus, changes: Partial<PurchaseOrderProps> = {}): void {
    assertTransition(TRANSITIONS, this.props.status, status)
    this.change({ ...changes, status })
  }

  private change(changes: Partial<PurchaseOrderProps>): void {
    this.props = { ...this.props, ...changes, version: this.props.version + 1 }
  }
}
