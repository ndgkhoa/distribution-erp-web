import { DomainError } from '#kernel/domain-error.ts'
import { toLocalDate } from '#kernel/local-date.ts'
import type { Transitions } from '#kernel/state-machine.ts'
import { assertTransition } from '#kernel/state-machine.ts'
import { compareFields, compareLines } from '#mock-api/documents/document-changes.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import type { ProductQuantity } from '#mock-api/documents/order-lines.ts'
import type { DeliveryStatus } from '#mock-api/generated/types.gen.ts'
import type { StockChange } from '#mock-api/inventory/stock-ledger.ts'

interface DeliveryLine extends ProductQuantity {
  readonly requestedQty: number | null
  readonly value: number | null
  readonly revenue: number | null
}

export interface DeliveryContent {
  readonly recipient: string | null
  readonly note: string | null
  readonly lines: readonly ProductQuantity[]
}

interface DeliveryOrigin {
  readonly id: string
  readonly number: string
  readonly orderId: string
  readonly customerId: string
  readonly salespersonId: string
  readonly warehouseId: string
  readonly createdBy: string
  readonly createdAt: string
}

export interface DeliveryProps extends DeliveryOrigin, Omit<DeliveryContent, 'lines'> {
  readonly version: number
  readonly status: DeliveryStatus
  readonly postedAt: string | null
  readonly cancelledAt: string | null
  readonly debt: Debt | null
  readonly lines: readonly DeliveryLine[]
}

interface Debt {
  readonly amount: number
  readonly dueOn: string
}

interface DeliveryTurnover {
  readonly date: string
  readonly sign: number
}

interface PostedLine {
  readonly requestedQty: number
  readonly value: number
  readonly revenue: number
}

interface PostedFigures {
  readonly lines: ReadonlyMap<string, PostedLine>
  readonly debt: Debt
}

const TRANSITIONS: Transitions<DeliveryStatus> = {
  draft: ['posted', 'cancelled'],
  posted: ['cancelled'],
  cancelled: [],
}

export class Delivery {
  private props: DeliveryProps

  private constructor(props: DeliveryProps) {
    this.props = props
  }

  static create(origin: DeliveryOrigin, content: DeliveryContent): Delivery {
    return new Delivery({
      ...origin,
      ...content,
      lines: toLines(content.lines),
      version: 1,
      status: 'draft',
      postedAt: null,
      cancelledAt: null,
      debt: null,
    })
  }

  static restore(props: DeliveryProps): Delivery {
    return new Delivery(props)
  }

  get leavingStock(): StockChange[] {
    const { warehouseId, lines } = this.props
    return lines.map(({ productId, quantity }) => ({ direction: 'out', warehouseId, productId, quantity }))
  }

  edit(content: DeliveryContent): HistoryChange[] {
    if (this.props.status !== 'draft') throw new DomainError('invalid_state', { from: this.props.status })
    const before = this.props
    this.change({ ...content, lines: toLines(content.lines) })
    return [
      ...compareFields(['recipient', 'note'], before, this.props),
      ...compareLines(quantitiesOf(before.lines), quantitiesOf(this.props.lines)),
    ]
  }

  post({ lines: posted, debt }: PostedFigures, postedAt: string): void {
    this.moveTo('posted')
    const lines = this.props.lines.map((line) => ({ ...line, ...posted.get(line.productId) }))
    this.change({ lines, debt, postedAt })
  }

  cancel(cancelledAt: string): void {
    this.moveTo('cancelled')
    this.change({ cancelledAt })
  }

  listTurnovers(): DeliveryTurnover[] {
    const { postedAt, cancelledAt } = this.props
    if (!postedAt) return []
    const posted = { date: toLocalDate(new Date(postedAt)), sign: 1 }
    return cancelledAt ? [posted, { date: toLocalDate(new Date(cancelledAt)), sign: -1 }] : [posted]
  }

  toProps(): DeliveryProps {
    return this.props
  }

  private moveTo(status: DeliveryStatus): void {
    assertTransition(TRANSITIONS, this.props.status, status)
    this.change({ status })
  }

  private change(changes: Partial<DeliveryProps>): void {
    this.props = { ...this.props, ...changes, version: this.props.version + 1 }
  }
}

function toLines(lines: readonly ProductQuantity[]): DeliveryLine[] {
  if (new Set(lines.map(({ productId }) => productId)).size !== lines.length) {
    throw new DomainError('product_repeated')
  }
  const leaving = lines.filter(({ quantity }) => quantity > 0)
  if (leaving.length === 0) throw new DomainError('delivery_has_no_goods')
  return leaving.map((line) => ({ ...line, requestedQty: null, value: null, revenue: null }))
}

function quantitiesOf(lines: readonly ProductQuantity[]): Map<string, number> {
  return new Map(lines.map(({ productId, quantity }) => [productId, quantity]))
}
