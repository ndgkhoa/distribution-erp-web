import Big from 'big.js'

import { Money } from '#kernel/money.ts'

const PERCENT = 100

interface PricedLine {
  readonly quantity: number
  readonly unitPrice: number
  readonly discountPercent: number
}

interface TaxedLine extends PricedLine {
  readonly vatPercent: number
}

interface VatTotal {
  readonly percent: number
  readonly base: Money
  readonly vat: Money
}

export interface OrderTotals {
  readonly net: Money
  readonly vat: Money
  readonly total: Money
  readonly vatByRate: readonly VatTotal[]
}

export function priceLine({ quantity, unitPrice, discountPercent }: PricedLine): Money {
  const paidShare = new Big(PERCENT).minus(discountPercent).div(PERCENT)
  return Money.vnd(unitPrice).times(paidShare.times(quantity))
}

interface TaxedAmount {
  readonly net: Money
  readonly vatPercent: number
}

export function totalOrder(lines: readonly TaxedLine[]): OrderTotals {
  return totalWithVat(lines.map((line) => ({ net: priceLine(line), vatPercent: line.vatPercent })))
}

export function totalWithVat(amounts: readonly TaxedAmount[]): OrderTotals {
  const percents = [...new Set(amounts.map(({ vatPercent }) => vatPercent))].toSorted((a, b) => a - b)
  const vatByRate = percents.map((percent) => {
    const base = sum(amounts.filter(({ vatPercent }) => vatPercent === percent).map(({ net }) => net))
    return { percent, base, vat: base.times(new Big(percent).div(PERCENT)) }
  })
  const net = sum(vatByRate.map(({ base }) => base))
  const vat = sum(vatByRate.map((rate) => rate.vat))
  return { net, vat, total: net.plus(vat), vatByRate }
}

function sum(amounts: readonly Money[]): Money {
  return amounts.reduce((total, amount) => total.plus(amount), Money.zero)
}
