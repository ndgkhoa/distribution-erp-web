import type { Clock } from '#kernel/clock.ts'
import { addDays, toLocalDate } from '#kernel/local-date.ts'
import { Money } from '#kernel/money.ts'
import { totalWithVat } from '#kernel/pricing.ts'
import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { openQty, shareAmount } from '#mock-api/documents/order-lines.ts'
import { StockLedger } from '#mock-api/inventory/stock-ledger.ts'
import type { StockDocumentReference } from '#mock-api/inventory/stock-movement-record.ts'
import { CustomerCredit } from '#mock-api/receivables/customer-credit.ts'
import type { Delivery } from '#mock-api/sales/delivery.ts'
import { requireOpen } from '#mock-api/sales/delivery-planner.ts'
import { DeliveryRepository } from '#mock-api/sales/delivery-repository.ts'
import type { SalesOrder } from '#mock-api/sales/sales-order.ts'
import { SalesOrderRepository } from '#mock-api/sales/sales-order-repository.ts'

export class DeliveryPosting {
  private readonly database: Database
  private readonly clock: Clock
  private readonly deliveries: DeliveryRepository
  private readonly orders: SalesOrderRepository
  private readonly history: DocumentHistory
  private readonly ledger: StockLedger
  private readonly credit: CustomerCredit

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
    this.deliveries = new DeliveryRepository(database)
    this.orders = new SalesOrderRepository(database)
    this.history = new DocumentHistory(database, clock)
    this.ledger = new StockLedger(database, clock)
    this.credit = new CustomerCredit(database, clock)
  }

  async loadOrder(delivery: Delivery): Promise<SalesOrder> {
    const { orderId } = delivery.toProps()
    const order = await this.orders.find(orderId)
    if (!order) throw new Error(`A delivery names the missing order ${orderId}`)
    return order
  }

  async post(delivery: Delivery, actorId: string): Promise<void> {
    const order = await this.loadOrder(delivery)
    const { id: deliveryId, lines, number, orderId, customerId } = delivery.toProps()
    requireOpen(order, lines)
    const orderLines = order.toProps().lines
    const earlier = await this.deliveries.listPostedOf(orderId)
    const earned = sumRevenue(earlier)
    order.deliver(lines)
    await this.orders.save(order)
    const movements = await this.ledger.post(toReference(delivery, actorId), delivery.leavingStock)
    const costs = new Map(movements.map(({ productId, value }) => [productId, -value]))
    const figures = lines.flatMap(({ productId, quantity }) => {
      const line = orderLines.find((orderLine) => orderLine.productId === productId)
      if (!line) return []
      const revenue = shareAmount(line, quantity, earned.get(productId) ?? 0)
      const value = costs.get(productId) ?? 0
      return [[productId, { requestedQty: openQty(line), value, revenue }] as const]
    })
    const postedLines = new Map(figures)
    const debt = {
      amount: shareTotal(order, postedLines, earlier),
      dueOn: await this.findDueDate(customerId),
    }
    delivery.post({ lines: postedLines, debt }, this.clock().toISOString())
    await this.credit.pay({ customerId, deliveryId, actorId }, debt.amount)
    await this.history.record({
      documentId: orderId,
      actorId,
      action: 'deliver',
      changes: [{ field: 'delivery', from: null, to: number }],
    })
  }

  async cancel(delivery: Delivery, actorId: string): Promise<void> {
    const wasPosted = delivery.toProps().status === 'posted'
    delivery.cancel(this.clock().toISOString())
    if (!wasPosted) return

    const order = await this.loadOrder(delivery)
    order.takeBack(delivery.toProps().lines)
    await this.ledger.reverse(toReference(delivery, actorId))
    const { id: deliveryId, customerId } = delivery.toProps()
    await this.credit.release({ customerId, deliveryId, actorId })
    await this.orders.save(order)
    await this.history.record({
      documentId: delivery.toProps().orderId,
      actorId,
      action: 'undo_delivery',
      changes: [{ field: 'delivery', from: delivery.toProps().number, to: null }],
    })
  }

  private async findDueDate(customerId: string): Promise<string> {
    const customer = await this.database.partners.get(customerId)
    return addDays(toLocalDate(this.clock()), customer?.paymentTermsDays ?? 0)
  }
}

function sumRevenue(deliveries: readonly Delivery[]): Map<string, number> {
  const earned = new Map<string, number>()
  for (const delivery of deliveries) {
    for (const { productId, revenue } of delivery.toProps().lines) {
      earned.set(productId, (earned.get(productId) ?? 0) + (revenue ?? 0))
    }
  }
  return earned
}

function shareTotal(
  order: SalesOrder,
  posted: ReadonlyMap<string, { readonly revenue: number }>,
  earlier: readonly Delivery[],
): number {
  if (order.deliveryStatus === 'full') {
    return earlier.reduce(
      (left, delivery) => left - (delivery.toProps().debt?.amount ?? 0),
      order.totals.total.amount,
    )
  }
  return totalWithVat(
    order.toProps().lines.map(({ productId, vatPercent }) => ({
      net: Money.vnd(posted.get(productId)?.revenue ?? 0),
      vatPercent,
    })),
  ).total.amount
}

function toReference(delivery: Delivery, actorId: string): StockDocumentReference {
  const { id, number } = delivery.toProps()
  return { type: 'delivery', id, number, actorId }
}
