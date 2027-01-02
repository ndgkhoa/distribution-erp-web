import { DomainError } from '#kernel/domain-error.ts'
import { toOptionalText } from '#kernel/optional-text.ts'
import type { Transitions } from '#kernel/state-machine.ts'
import { assertTransition } from '#kernel/state-machine.ts'
import { compareLines } from '#mock-api/documents/document-changes.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import type { StockCountStatus } from '#mock-api/generated/types.gen.ts'
import type { StockBalanceProps } from '#mock-api/inventory/stock-balance.ts'
import type { StockChange } from '#mock-api/inventory/stock-ledger.ts'

export interface StockCountLine {
  readonly productId: string
  readonly recordedQty: number
  readonly recordedValue: number
  readonly purchasePrice: number
  readonly countedQty: number | null
  readonly reason: string | null
}

export interface StockCountOpening {
  readonly id: string
  readonly number: string
  readonly warehouseId: string
  readonly categoryName: string | null
  readonly note: string | null
  readonly createdBy: string
  readonly createdAt: string
  readonly lines: readonly StockCountLine[]
}

export interface StockCountProps extends StockCountOpening {
  readonly version: number
  readonly status: StockCountStatus
  readonly counterIds: readonly string[]
}

export interface CountEntry {
  readonly productId: string
  readonly countedQty: number | null
  readonly reason: string | null
}

export type RecordedStock = ReadonlyMap<string, Pick<StockBalanceProps, 'onHand' | 'value'>>

interface CountingContext {
  readonly counterId: string
  readonly stock: RecordedStock
}

const TRANSITIONS: Transitions<StockCountStatus> = {
  draft: ['pending_approval', 'cancelled'],
  pending_approval: ['draft', 'posted', 'cancelled'],
  posted: ['cancelled'],
  cancelled: [],
}

export class StockCount {
  private props: StockCountProps

  private constructor(props: StockCountProps) {
    this.props = props
  }

  static open(opening: StockCountOpening): StockCount {
    if (opening.lines.length === 0) throw new DomainError('count_has_no_products')
    return new StockCount({ ...opening, version: 1, status: 'draft', counterIds: [opening.createdBy] })
  }

  static restore(props: StockCountProps): StockCount {
    return new StockCount(props)
  }

  get isOpen(): boolean {
    return this.props.status === 'draft' || this.props.status === 'pending_approval'
  }

  track(stock: RecordedStock): void {
    if (this.props.status !== 'draft') return
    const lines = this.props.lines.map((line) => (line.countedQty === null ? recordStock(line, stock) : line))
    this.props = { ...this.props, lines }
  }

  enter(entries: readonly CountEntry[], { counterId, stock }: CountingContext): HistoryChange[] {
    if (this.props.status !== 'draft') throw new DomainError('invalid_state', { from: this.props.status })
    const entered = new Map(entries.map((entry) => [entry.productId, entry]))
    const lines = this.props.lines.map((line) => applyEntry(line, entered.get(line.productId), stock))
    const known = new Set(lines.map(({ productId }) => productId))
    if (entries.some(({ productId }) => !known.has(productId))) throw new DomainError('line_not_found')

    const before = this.props.lines
    if (lines.every((line, index) => line === before[index])) return []
    this.change({ lines, counterIds: [...new Set([...this.props.counterIds, counterId])] })
    return [
      ...compareLines(mapLines(before, 'countedQty'), mapLines(lines, 'countedQty')),
      ...compareLines(mapLines(before, 'reason'), mapLines(lines, 'reason'), 'reason'),
    ]
  }

  submit(): void {
    const counted = this.props.lines.filter(({ countedQty }) => countedQty !== null)
    if (counted.length === 0) throw new DomainError('nothing_counted')
    if (counted.some((line) => differenceOf(line) !== 0 && !line.reason)) {
      throw new DomainError('difference_reason_missing')
    }
    this.moveTo('pending_approval')
  }

  approve(approverId: string): void {
    if (this.isCountedBy(approverId)) throw new DomainError('self_approval_forbidden')
    this.moveTo('posted')
  }

  reject(): void {
    this.moveTo('draft')
  }

  cancel(): void {
    this.moveTo('cancelled')
  }

  isCountedBy(userId: string): boolean {
    return this.props.counterIds.includes(userId)
  }

  movements(): StockChange[] {
    const { warehouseId, lines } = this.props
    return lines.flatMap((line): StockChange[] => {
      const { productId, purchasePrice } = line
      const difference = differenceOf(line) ?? 0
      if (difference === 0) return []
      const item = { warehouseId, productId, quantity: Math.abs(difference) }
      return [difference > 0 ? { ...item, direction: 'found', purchasePrice } : { ...item, direction: 'out' }]
    })
  }

  toProps(): StockCountProps {
    return this.props
  }

  private moveTo(status: StockCountStatus): void {
    assertTransition(TRANSITIONS, this.props.status, status)
    this.change({ status })
  }

  private change(changes: Partial<StockCountProps>): void {
    this.props = { ...this.props, ...changes, version: this.props.version + 1 }
  }
}

export function differenceOf({ countedQty, recordedQty }: StockCountLine): number | null {
  return countedQty === null ? null : countedQty - recordedQty
}

function applyEntry(
  line: StockCountLine,
  entry: CountEntry | undefined,
  stock: RecordedStock,
): StockCountLine {
  if (!entry) return line
  const { countedQty } = entry
  const isCountedAgain = countedQty !== line.countedQty
  const counted = isCountedAgain ? { ...recordStock(line, stock), countedQty } : line
  const reason = differenceOf(counted) ? toOptionalText(entry.reason) : null
  return isCountedAgain || line.reason !== reason ? { ...counted, reason } : line
}

function recordStock(line: StockCountLine, stock: RecordedStock): StockCountLine {
  const { onHand = 0, value = 0 } = stock.get(line.productId) ?? {}
  return { ...line, recordedQty: onHand, recordedValue: value }
}

function mapLines<Key extends 'countedQty' | 'reason'>(
  lines: readonly StockCountLine[],
  key: Key,
): Map<string, StockCountLine[Key]> {
  return new Map(lines.map((line) => [line.productId, line[key]]))
}
