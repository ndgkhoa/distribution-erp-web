import { DomainError } from '#kernel/domain-error.ts'
import type { OrderTotals } from '#kernel/pricing.ts'
import { totalOrder } from '#kernel/pricing.ts'
import type { Transitions } from '#kernel/state-machine.ts'
import { assertTransition } from '#kernel/state-machine.ts'
import { compareFields } from '#mock-api/documents/document-changes.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import type {
  OrderLine,
  OrderProgress,
  PlannedLine,
  ProductQuantity,
} from '#mock-api/documents/order-lines.ts'
import {
  applyVat,
  changeDone,
  listLineChanges,
  openQty,
  progressOf,
  toOpenLines,
  undo,
} from '#mock-api/documents/order-lines.ts'
import type { SalesOrderStatus } from '#mock-api/generated/types.gen.ts'

export interface SalesOrderPlan {
  readonly customerId: string
  readonly warehouseId: string
  readonly deliveryAddress: string
  readonly expectedOn: string | null
  readonly note: string | null
  readonly lines: readonly PlannedLine[]
}

interface SalesOrderOrigin {
  readonly id: string
  readonly number: string
  readonly orderedOn: string
  readonly createdBy: string
  readonly createdAt: string
}

export interface SalesOrderProps extends SalesOrderOrigin, Omit<SalesOrderPlan, 'lines'> {
  readonly version: number
  readonly status: SalesOrderStatus
  readonly lines: readonly OrderLine[]
}

const COMPARED_FIELDS = ['customerId', 'warehouseId', 'deliveryAddress', 'expectedOn', 'note'] as const

const TRANSITIONS: Transitions<SalesOrderStatus> = {
  draft: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'closed', 'cancelled'],
  completed: ['confirmed'],
  closed: [],
  cancelled: [],
}

export class SalesOrder {
  private props: SalesOrderProps

  private constructor(props: SalesOrderProps) {
    this.props = props
  }

  static create(origin: SalesOrderOrigin, plan: SalesOrderPlan): SalesOrder {
    return new SalesOrder({
      ...origin,
      ...plan,
      lines: toOpenLines(plan.lines),
      version: 1,
      status: 'draft',
    })
  }

  static restore(props: SalesOrderProps): SalesOrder {
    return new SalesOrder(props)
  }

  get totals(): OrderTotals {
    return totalOrder(this.props.lines)
  }

  get deliveryStatus(): OrderProgress {
    return progressOf(this.props.lines)
  }

  edit(plan: SalesOrderPlan): HistoryChange[] {
    this.assertStatus('draft')
    const before = this.props
    this.change({ ...plan, lines: toOpenLines(plan.lines) })
    const after = this.props
    return [...compareFields(COMPARED_FIELDS, before, after), ...listLineChanges(before.lines, after.lines)]
  }

  renewVat(percents: ReadonlyMap<string, number>): HistoryChange[] {
    this.assertStatus('draft')
    const lines = applyVat(this.props.lines, percents)
    const changes = listLineChanges(this.props.lines, lines)
    if (changes.length > 0) this.change({ lines })
    return changes
  }

  confirm(available: ReadonlyMap<string, number>): void {
    if (this.props.lines.length === 0) throw new DomainError('order_has_no_lines')
    this.assertStatus('draft')
    const short = this.listShort(available)
    if (short.length > 0) throw new DomainError('insufficient_stock', { product_ids: short })
    this.moveTo('confirmed')
  }

  listShort(available: ReadonlyMap<string, number>): string[] {
    const { warehouseId, lines } = this.props
    return lines
      .filter((line) => openQty(line) > (available.get(`${warehouseId}/${line.productId}`) ?? 0))
      .map(({ productId }) => productId)
  }

  cancel(): void {
    if (this.deliveryStatus !== 'none') throw new DomainError('already_delivered')
    this.moveTo('cancelled')
  }

  close(): void {
    this.moveTo('closed')
  }

  deliver(delivered: readonly ProductQuantity[]): void {
    this.assertStatus('confirmed')
    this.change({ lines: changeDone(this.props.lines, delivered, 'over_delivery') })
    if (this.deliveryStatus === 'full') this.moveTo('completed')
  }

  takeBack(delivered: readonly ProductQuantity[]): void {
    this.change({ lines: changeDone(this.props.lines, undo(delivered), 'over_delivery') })
    if (this.props.status === 'completed' && this.deliveryStatus !== 'full') this.moveTo('confirmed')
  }

  toProps(): SalesOrderProps {
    return this.props
  }

  private assertStatus(status: SalesOrderStatus): void {
    if (this.props.status !== status) throw new DomainError('invalid_state', { from: this.props.status })
  }

  private moveTo(status: SalesOrderStatus): void {
    assertTransition(TRANSITIONS, this.props.status, status)
    this.change({ status })
  }

  private change(changes: Partial<SalesOrderProps>): void {
    this.props = { ...this.props, ...changes, version: this.props.version + 1 }
  }
}
