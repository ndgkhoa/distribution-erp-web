import type { DateRange } from '#kernel/local-date.ts'
import { isWithin } from '#kernel/local-date.ts'
import type { Database } from '#mock-api/database.ts'
import type { HistoryRecord } from '#mock-api/documents/document-history.ts'
import { toHistoryEntries } from '#mock-api/documents/document-view.ts'
import { openQty, orderedQty } from '#mock-api/documents/order-lines.ts'
import type {
  Delivery as DeliveryResponse,
  DeliverySummary,
  NamedReference,
  StockProduct,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { loadStockProducts } from '#mock-api/inventory/stock-view.ts'
import { sumPaid, toDebt } from '#mock-api/receivables/customer-debt.ts'
import type { Delivery } from '#mock-api/sales/delivery.ts'
import { listDeliveryActions } from '#mock-api/sales/delivery-policy.ts'
import type { SalesOrderProps } from '#mock-api/sales/sales-order.ts'

interface DeliveryLookups {
  readonly products: ReadonlyMap<string, StockProduct>
  readonly names: ReadonlyMap<string, string>
  readonly orders: ReadonlyMap<string, SalesOrderProps>
  readonly paid: ReadonlyMap<string, number>
}

export class DeliveryView {
  private readonly actor: Actor
  private readonly lookups: DeliveryLookups

  private constructor(actor: Actor, lookups: DeliveryLookups) {
    this.actor = actor
    this.lookups = lookups
  }

  static async load(database: Database, actor: Actor): Promise<DeliveryView> {
    const orders = await database.salesOrders.toArray()
    const users = await database.users.toArray()
    const records = [...(await database.warehouses.toArray()), ...(await database.partners.toArray())]
    return new DeliveryView(actor, {
      products: await loadStockProducts(database),
      names: new Map([
        ...records.map(({ id, name }) => [id, name] as const),
        ...users.map(({ id, fullName }) => [id, fullName] as const),
        ...orders.map(({ id, number }) => [id, number] as const),
      ]),
      orders: new Map(orders.map((order) => [order.id, order])),
      paid: sumPaid(await database.payments.toArray()),
    })
  }

  toSummary(delivery: Delivery, period: DateRange = {}): DeliverySummary {
    const props = delivery.toProps()
    return {
      id: props.id,
      number: props.number,
      status: props.status,
      order: this.toReference(props.orderId),
      customer: this.toReference(props.customerId),
      warehouse: this.toReference(props.warehouseId),
      recipient: props.recipient,
      salesperson: this.toReference(props.salespersonId),
      created_by: this.toReference(props.createdBy),
      created_at: props.createdAt,
      posted_at: props.postedAt,
      cancelled_at: props.cancelledAt,
      line_count: props.lines.length,
      ...(props.postedAt && this.toFigures(delivery, period)),
    }
  }

  toDetails(delivery: Delivery, history: readonly HistoryRecord[]): DeliveryResponse {
    const { version, note, lines, orderId } = delivery.toProps()
    const { products, names, orders, paid } = this.lookups
    const debt = this.actor.can('receivable.read') ? toDebt(delivery.toProps(), paid) : undefined
    const orderLines = new Map(orders.get(orderId)?.lines.map((line) => [line.productId, line]))
    const seesCost = this.actor.can('product.cost')
    return {
      ...this.toSummary(delivery),
      ...(debt && { debt: { amount: debt.amount, paid: debt.paid, due_on: debt.dueOn } }),
      delivery_address: orders.get(orderId)?.deliveryAddress ?? '',
      version,
      note,
      lines: lines.flatMap(({ productId, quantity, requestedQty, value, revenue }) => {
        const product = products.get(productId)
        const orderLine = orderLines.get(productId)
        if (!product || !orderLine) return []
        return [
          {
            product,
            ordered: orderedQty(orderLine),
            open: openQty(orderLine),
            requested: requestedQty ?? openQty(orderLine),
            quantity,
            ...(revenue !== null && { revenue }),
            ...(seesCost && value !== null && { value }),
          },
        ]
      }),
      history: toHistoryEntries(history, {
        names,
        fields: new Map([...products].map(([id, { sku }]) => [id, sku])),
      }),
      allowed_actions: listDeliveryActions(this.actor, delivery),
    }
  }

  private toFigures(delivery: Delivery, period: DateRange): Pick<DeliverySummary, 'revenue' | 'cost'> {
    const { lines } = delivery.toProps()
    const sign = delivery
      .listTurnovers()
      .filter(({ date }) => isWithin(date, period))
      .reduce((sum, turnover) => sum + turnover.sign, 0)
    return {
      revenue: sign * lines.reduce((sum, { revenue }) => sum + (revenue ?? 0), 0),
      ...(this.actor.can('product.cost') && {
        cost: sign * lines.reduce((sum, { value }) => sum + (value ?? 0), 0),
      }),
    }
  }

  private toReference(id: string): NamedReference {
    return { id, name: this.lookups.names.get(id) ?? '' }
  }
}
