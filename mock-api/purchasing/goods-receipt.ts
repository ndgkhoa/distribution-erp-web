import { DomainError } from '#kernel/domain-error.ts'
import type { Transitions } from '#kernel/state-machine.ts'
import { assertTransition } from '#kernel/state-machine.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import type { GoodsReceiptStatus } from '#mock-api/generated/types.gen.ts'
import type { StockChange } from '#mock-api/inventory/stock-ledger.ts'

interface CountedLine {
  readonly productId: string
  readonly acceptedQty: number
  readonly rejectedQty: number
}

interface GoodsReceiptLine extends CountedLine {
  readonly value: number | null
}

export interface GoodsReceiptContent {
  readonly deliveryNote: string | null
  readonly note: string | null
  readonly lines: readonly CountedLine[]
}

interface GoodsReceiptOrigin {
  readonly id: string
  readonly number: string
  readonly orderId: string
  readonly supplierId: string
  readonly warehouseId: string
  readonly quarantineId: string
  readonly createdBy: string
  readonly createdAt: string
}

export interface GoodsReceiptProps extends GoodsReceiptOrigin, Omit<GoodsReceiptContent, 'lines'> {
  readonly version: number
  readonly status: GoodsReceiptStatus
  readonly postedAt: string | null
  readonly lines: readonly GoodsReceiptLine[]
}

const TRANSITIONS: Transitions<GoodsReceiptStatus> = {
  draft: ['posted', 'cancelled'],
  posted: ['cancelled'],
  cancelled: [],
}

export class GoodsReceipt {
  private props: GoodsReceiptProps

  private constructor(props: GoodsReceiptProps) {
    this.props = props
  }

  static create(origin: GoodsReceiptOrigin, content: GoodsReceiptContent): GoodsReceipt {
    return new GoodsReceipt({
      ...origin,
      ...content,
      lines: toLines(content.lines),
      version: 1,
      status: 'draft',
      postedAt: null,
    })
  }

  static restore(props: GoodsReceiptProps): GoodsReceipt {
    return new GoodsReceipt(props)
  }

  get accepted(): { readonly productId: string; readonly quantity: number }[] {
    return this.props.lines
      .filter(({ acceptedQty }) => acceptedQty > 0)
      .map(({ productId, acceptedQty }) => ({ productId, quantity: acceptedQty }))
  }

  edit(content: GoodsReceiptContent): HistoryChange[] {
    if (this.props.status !== 'draft') throw new DomainError('invalid_state', { from: this.props.status })
    const before = describe(this.props.lines)
    this.change({ ...content, lines: toLines(content.lines) })
    const after = describe(this.props.lines)
    return [...new Set([...before.keys(), ...after.keys()])].flatMap((productId) => {
      const from = before.get(productId) ?? null
      const to = after.get(productId) ?? null
      return from === to ? [] : [{ field: productId, from, to }]
    })
  }

  post(values: ReadonlyMap<string, number>, postedAt: string): StockChange[] {
    this.moveTo('posted')
    const lines = this.props.lines.map((line) => ({ ...line, value: values.get(line.productId) ?? 0 }))
    this.change({ lines, postedAt })
    const { warehouseId, quarantineId } = this.props
    return lines.flatMap(({ productId, acceptedQty, rejectedQty, value }): StockChange[] => [
      ...(acceptedQty > 0
        ? [{ direction: 'in' as const, warehouseId, productId, quantity: acceptedQty, value }]
        : []),
      ...(rejectedQty > 0
        ? [
            {
              direction: 'in' as const,
              warehouseId: quarantineId,
              productId,
              quantity: rejectedQty,
              value: 0,
            },
          ]
        : []),
    ])
  }

  cancel(): void {
    this.moveTo('cancelled')
  }

  toProps(): GoodsReceiptProps {
    return this.props
  }

  private moveTo(status: GoodsReceiptStatus): void {
    assertTransition(TRANSITIONS, this.props.status, status)
    this.change({ status })
  }

  private change(changes: Partial<GoodsReceiptProps>): void {
    this.props = { ...this.props, ...changes, version: this.props.version + 1 }
  }
}

function toLines(lines: readonly CountedLine[]): GoodsReceiptLine[] {
  if (new Set(lines.map(({ productId }) => productId)).size !== lines.length) {
    throw new DomainError('product_repeated')
  }
  const arrived = lines.filter(({ acceptedQty, rejectedQty }) => acceptedQty + rejectedQty > 0)
  if (arrived.length === 0) throw new DomainError('receipt_has_no_goods')
  return arrived.map((line) => ({ ...line, value: null }))
}

function describe(lines: readonly CountedLine[]): Map<string, string> {
  return new Map(
    lines.map(({ productId, acceptedQty, rejectedQty }) => [productId, `${acceptedQty} / ${rejectedQty}`]),
  )
}
