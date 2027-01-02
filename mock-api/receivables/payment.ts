import { DomainError } from '#kernel/domain-error.ts'
import type { Transitions } from '#kernel/state-machine.ts'
import { assertTransition } from '#kernel/state-machine.ts'
import { compareLines } from '#mock-api/documents/document-changes.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import type { PaymentMethod, PaymentStatus } from '#mock-api/generated/types.gen.ts'

export interface Allocation {
  readonly deliveryId: string
  readonly amount: number
}

interface Split {
  readonly allocations: readonly Allocation[]
  readonly openAmounts: ReadonlyMap<string, number>
}

interface PaymentContent {
  readonly customerId: string
  readonly method: PaymentMethod
  readonly amount: number
  readonly payer: string | null
  readonly bankReference: string | null
  readonly note: string | null
}

interface PaymentOrigin {
  readonly id: string
  readonly number: string
  readonly createdBy: string
  readonly createdAt: string
}

export interface PaymentProps extends PaymentOrigin, PaymentContent {
  readonly version: number
  readonly status: PaymentStatus
  readonly cancelledAt: string | null
  readonly allocations: readonly Allocation[]
}

const TRANSITIONS: Transitions<PaymentStatus> = {
  posted: ['cancelled'],
  cancelled: [],
}

export class Payment {
  private props: PaymentProps

  private constructor(props: PaymentProps) {
    this.props = props
  }

  static record(origin: PaymentOrigin, content: PaymentContent, split: Split): Payment {
    const props: PaymentProps = {
      ...origin,
      ...content,
      version: 1,
      status: 'posted',
      cancelledAt: null,
      allocations: [],
    }
    return new Payment({ ...props, allocations: new Payment(props).check(split) })
  }

  static restore(props: PaymentProps): Payment {
    return new Payment(props)
  }

  get prepaid(): number {
    const { status, amount, allocations } = this.props
    return status === 'posted' ? amount - sumOf(allocations) : 0
  }

  allocate(split: Split): HistoryChange[] {
    this.assertPosted()
    return this.replaceAllocations(this.check(split))
  }

  useCreditFor(deliveryId: string, open: number): HistoryChange[] {
    const amount = Math.min(this.prepaid, open)
    return amount > 0 ? this.replaceAllocations([...this.props.allocations, { deliveryId, amount }]) : []
  }

  release(released: string): HistoryChange[] {
    return this.replaceAllocations(this.props.allocations.filter(({ deliveryId }) => deliveryId !== released))
  }

  cancel(cancelledAt: string): void {
    assertTransition(TRANSITIONS, this.props.status, 'cancelled')
    this.change({ status: 'cancelled', cancelledAt })
  }

  toProps(): PaymentProps {
    return this.props
  }

  private check({ allocations: wanted, openAmounts }: Split): Allocation[] {
    const allocations = wanted.filter(({ amount }) => amount > 0)
    if (new Set(allocations.map(({ deliveryId }) => deliveryId)).size !== allocations.length) {
      throw new DomainError('delivery_repeated')
    }
    for (const { deliveryId, amount } of allocations) {
      const open = (openAmounts.get(deliveryId) ?? 0) + this.allocatedTo(deliveryId)
      if (amount > open) throw new DomainError('over_allocation', { delivery_id: deliveryId, open })
    }
    if (sumOf(allocations) > this.props.amount) throw new DomainError('allocated_above_payment')
    return allocations
  }

  private allocatedTo(wanted: string): number {
    return sumOf(this.props.allocations.filter(({ deliveryId }) => deliveryId === wanted))
  }

  private replaceAllocations(allocations: readonly Allocation[]): HistoryChange[] {
    const changes = compareLines(amountsOf(this.props.allocations), amountsOf(allocations), 'amount')
    if (changes.length > 0) this.change({ allocations })
    return changes
  }

  private assertPosted(): void {
    if (this.props.status !== 'posted') throw new DomainError('invalid_state', { from: this.props.status })
  }

  private change(changes: Partial<PaymentProps>): void {
    this.props = { ...this.props, ...changes, version: this.props.version + 1 }
  }
}

function sumOf(allocations: readonly Allocation[]): number {
  return allocations.reduce((sum, { amount }) => sum + amount, 0)
}

function amountsOf(allocations: readonly Allocation[]): Map<string, number> {
  return new Map(allocations.map(({ deliveryId, amount }) => [deliveryId, amount]))
}
