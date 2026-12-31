import { DomainError } from '#kernel/domain-error.ts'
import type { Transitions } from '#kernel/state-machine.ts'
import { assertTransition } from '#kernel/state-machine.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import type { StockTransferStatus } from '#mock-api/generated/types.gen.ts'
import type { PostedMovement, StockChange } from '#mock-api/inventory/stock-ledger.ts'

interface StockTransferLine {
  readonly productId: string
  readonly quantity: number
  readonly value: number | null
}

export interface StockTransferPlan {
  readonly fromWarehouseId: string
  readonly toWarehouseId: string
  readonly note: string | null
  readonly lines: readonly Pick<StockTransferLine, 'productId' | 'quantity'>[]
}

interface StockTransferOrigin {
  readonly id: string
  readonly number: string
  readonly transitId: string
  readonly createdBy: string
  readonly createdAt: string
}

export interface StockTransferProps extends StockTransferOrigin, StockTransferPlan {
  readonly version: number
  readonly status: StockTransferStatus
  readonly lines: readonly StockTransferLine[]
}

const TRANSITIONS: Transitions<StockTransferStatus> = {
  draft: ['in_transit', 'cancelled'],
  in_transit: ['received', 'cancelled'],
  received: [],
  cancelled: [],
}

export class StockTransfer {
  private props: StockTransferProps

  private constructor(props: StockTransferProps) {
    this.props = props
  }

  static create(origin: StockTransferOrigin, plan: StockTransferPlan): StockTransfer {
    return new StockTransfer({ ...origin, ...toPlannedProps(plan), version: 1, status: 'draft' })
  }

  static restore(props: StockTransferProps): StockTransfer {
    return new StockTransfer(props)
  }

  get isOpen(): boolean {
    return this.props.status === 'draft' || this.props.status === 'in_transit'
  }

  edit(plan: StockTransferPlan): HistoryChange[] {
    if (this.props.status !== 'draft') throw new DomainError('invalid_state', { from: this.props.status })
    const before = quantitiesOf(this.props.lines)
    this.change(toPlannedProps(plan))
    const after = quantitiesOf(this.props.lines)
    return [...new Set([...before.keys(), ...after.keys()])].flatMap((productId) => {
      const from = before.get(productId) ?? null
      const to = after.get(productId) ?? null
      return from === to ? [] : [{ field: productId, from, to }]
    })
  }

  dispatch(): StockChange[] {
    this.moveTo('in_transit')
    const { fromWarehouseId, transitId } = this.props
    return this.props.lines.map(({ productId, quantity }) => ({
      direction: 'move',
      warehouseId: fromWarehouseId,
      toWarehouseId: transitId,
      productId,
      quantity,
    }))
  }

  carryValues(movements: readonly PostedMovement[]): void {
    const { transitId } = this.props
    const values = new Map(
      movements
        .filter(({ warehouseId }) => warehouseId === transitId)
        .map(({ productId, value }) => [productId, value]),
    )
    const lines = this.props.lines.map((line) => ({ ...line, value: values.get(line.productId) ?? null }))
    this.props = { ...this.props, lines }
  }

  receive(): StockChange[] {
    this.moveTo('received')
    const { toWarehouseId, transitId } = this.props
    return this.props.lines.map(({ productId, quantity, value }) => ({
      direction: 'move',
      warehouseId: transitId,
      toWarehouseId,
      productId,
      quantity,
      value: value ?? 0,
    }))
  }

  cancel(): void {
    this.moveTo('cancelled')
  }

  toProps(): StockTransferProps {
    return this.props
  }

  private moveTo(status: StockTransferStatus): void {
    assertTransition(TRANSITIONS, this.props.status, status)
    this.change({ status })
  }

  private change(changes: Partial<StockTransferProps>): void {
    this.props = { ...this.props, ...changes, version: this.props.version + 1 }
  }
}

function toPlannedProps(plan: StockTransferPlan): Omit<StockTransferPlan, 'lines'> & {
  readonly lines: readonly StockTransferLine[]
} {
  if (plan.fromWarehouseId === plan.toWarehouseId) throw new DomainError('same_warehouse')
  if (plan.lines.length === 0) throw new DomainError('transfer_has_no_lines')
  if (new Set(plan.lines.map(({ productId }) => productId)).size !== plan.lines.length) {
    throw new DomainError('product_repeated')
  }
  return { ...plan, lines: plan.lines.map((line) => ({ ...line, value: null })) }
}

function quantitiesOf(lines: readonly StockTransferLine[]): Map<string, number> {
  return new Map(lines.map(({ productId, quantity }) => [productId, quantity]))
}
