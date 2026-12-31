import Big from 'big.js'

import { DomainError } from '#kernel/domain-error.ts'
import { Money } from '#kernel/money.ts'

export interface StockBalanceProps {
  readonly warehouseId: string
  readonly productId: string
  readonly onHand: number
  readonly value: number
}

const AVERAGE_COST_DECIMALS = 4

export class StockBalance {
  private props: StockBalanceProps

  private constructor(props: StockBalanceProps) {
    this.props = props
  }

  static empty(warehouseId: string, productId: string): StockBalance {
    return new StockBalance({ warehouseId, productId, onHand: 0, value: 0 })
  }

  static restore(props: StockBalanceProps): StockBalance {
    return new StockBalance(props)
  }

  get averageCost(): number {
    const { onHand, value } = this.props
    if (onHand === 0) return 0
    return new Big(value).div(onHand).round(AVERAGE_COST_DECIMALS, Big.roundHalfUp).toNumber()
  }

  receive(quantity: number, value: number): void {
    requireQuantity(quantity)
    this.change(quantity, value)
  }

  issue(quantity: number): number {
    this.requireStock(quantity)
    const { onHand, value } = this.props
    const issuedValue = Money.vnd(value).share(quantity, onHand).amount
    this.change(-quantity, -issuedValue)
    return issuedValue
  }

  find(quantity: number, purchasePrice: number): number {
    const foundValue = this.estimate(quantity, purchasePrice)
    this.receive(quantity, foundValue)
    return foundValue
  }

  estimate(quantity: number, purchasePrice: number): number {
    const { onHand, value } = this.props
    return onHand === 0
      ? Money.vnd(purchasePrice).times(quantity).amount
      : Money.vnd(value).share(quantity, onHand).amount
  }

  takeBack(quantity: number, receivedValue: number): number {
    this.requireStock(quantity)
    const { onHand, value } = this.props
    const takenValue = quantity === onHand ? value : Math.min(receivedValue, value)
    this.change(-quantity, -takenValue)
    return takenValue
  }

  toProps(): StockBalanceProps {
    return this.props
  }

  private requireStock(quantity: number): void {
    requireQuantity(quantity)
    const { warehouseId, productId, onHand } = this.props
    if (quantity > onHand) {
      throw new DomainError('insufficient_stock', {
        warehouse_id: warehouseId,
        product_id: productId,
        on_hand: onHand,
      })
    }
  }

  private change(quantity: number, value: number): void {
    this.props = {
      ...this.props,
      onHand: this.props.onHand + quantity,
      value: Money.vnd(this.props.value).plus(Money.vnd(value)).amount,
    }
  }
}

function requireQuantity(quantity: number): void {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new DomainError('invalid_quantity', { quantity })
  }
}
