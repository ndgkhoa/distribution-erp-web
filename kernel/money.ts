import Big from 'big.js'

import { DomainError } from '#kernel/domain-error.ts'

export class Money {
  static readonly zero = new Money(0)
  readonly amount: number

  private constructor(amount: number) {
    this.amount = amount
  }

  static vnd(amount: number): Money {
    if (!Number.isSafeInteger(amount)) throw new DomainError('invalid_amount', { amount })
    return new Money(amount)
  }

  plus(other: Money): Money {
    return Money.vnd(this.amount + other.amount)
  }

  times(factor: Big.BigSource): Money {
    return Money.vnd(new Big(this.amount).times(factor).round(0, Big.roundHalfUp).toNumber())
  }

  share(part: number, whole: number): Money {
    return Money.vnd(new Big(this.amount).times(part).div(whole).round(0, Big.roundHalfUp).toNumber())
  }
}
