import { Money } from '#kernel/money.ts'

export function spreadOver(amount: number, openAmounts: readonly number[]): number[] {
  let left = Money.vnd(amount).amount
  return openAmounts.map((open) => {
    const part = Math.max(Math.min(left, open), 0)
    left -= part
    return part
  })
}
