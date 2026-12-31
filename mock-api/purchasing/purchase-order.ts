import { DomainError } from '#kernel/domain-error.ts'
import type { OrderTotals } from '#kernel/pricing.ts'
import { totalOrder } from '#kernel/pricing.ts'
import type { Transitions } from '#kernel/state-machine.ts'
import { assertTransition } from '#kernel/state-machine.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import type { PurchaseOrderLine, PurchaseOrderPlan } from '#mock-api/purchasing/purchase-order-lines.ts'
import {
  changeReceived,
  listPlanChanges,
  orderedQty,
  toOpenLines,
  valueReceived,
} from '#mock-api/purchasing/purchase-order-lines.ts'

export type PurchaseOrderStatus =
  'draft' | 'pending_approval' | 'approved' | 'completed' | 'closed' | 'cancelled'

type ReceiptStatus = 'none' | 'partial' | 'full'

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
  readonly lines: readonly PurchaseOrderLine[]
}

export interface ReceivedQuantity {
  readonly productId: string
  readonly quantity: number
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
    })
  }

  static restore(props: PurchaseOrderProps): PurchaseOrder {
    return new PurchaseOrder(props)
  }

  get totals(): OrderTotals {
    return totalOrder(this.props.lines)
  }

  get receiptStatus(): ReceiptStatus {
    const { lines } = this.props
    if (lines.every(({ receivedQty }) => receivedQty === 0)) return 'none'
    return lines.every((line) => line.receivedQty === orderedQty(line)) ? 'full' : 'partial'
  }

  edit(plan: PurchaseOrderPlan): HistoryChange[] {
    this.assertStatus('draft')
    const before = this.props
    this.change({ ...plan, lines: toOpenLines(plan.lines) })
    return listPlanChanges(before, this.props)
  }

  submit(approvalThreshold: number): void {
    if (this.props.lines.length === 0) throw new DomainError('order_has_no_lines')
    this.moveTo('pending_approval')
    if (this.totals.total.amount < approvalThreshold) this.moveTo('approved')
  }

  approve(approverId: string): void {
    if (approverId === this.props.createdBy) throw new DomainError('self_approval_forbidden')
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

  receive(received: readonly ReceivedQuantity[]): Map<string, number> {
    this.assertStatus('approved')
    const values = valueReceived(this.props.lines, received)
    this.change({ lines: changeReceived(this.props.lines, received) })
    if (this.receiptStatus === 'full') this.moveTo('completed')
    return values
  }

  takeBack(received: readonly ReceivedQuantity[]): void {
    const returned = received.map(({ productId, quantity }) => ({ productId, quantity: -quantity }))
    this.change({ lines: changeReceived(this.props.lines, returned) })
    if (this.props.status === 'completed' && this.receiptStatus !== 'full') this.moveTo('approved')
  }

  toProps(): PurchaseOrderProps {
    return this.props
  }

  private assertStatus(status: PurchaseOrderStatus): void {
    if (this.props.status !== status) throw new DomainError('invalid_state', { from: this.props.status })
  }

  private moveTo(status: PurchaseOrderStatus): void {
    assertTransition(TRANSITIONS, this.props.status, status)
    this.change({ status })
  }

  private change(changes: Partial<PurchaseOrderProps>): void {
    this.props = { ...this.props, ...changes, version: this.props.version + 1 }
  }
}
