import Big from 'big.js'

import { priceLine } from '#kernel/pricing.ts'
import type { OrderLine } from '#mock-api/documents/order-lines.ts'
import { openQty, orderedQty } from '#mock-api/documents/order-lines.ts'

export function shareRevenue(line: OrderLine, quantity: number, alreadyEarned: number): number {
  const net = priceLine(line)
  if (quantity === openQty(line)) return net.amount - alreadyEarned
  return net.times(new Big(quantity).div(orderedQty(line))).amount
}
