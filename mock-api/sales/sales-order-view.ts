import { priceLine } from '#kernel/pricing.ts'
import type { Database } from '#mock-api/database.ts'
import type { HistoryRecord } from '#mock-api/documents/document-history.ts'
import { toHistoryEntries } from '#mock-api/documents/document-view.ts'
import type { OrderLine } from '#mock-api/documents/order-lines.ts'
import { openQty, orderedQty } from '#mock-api/documents/order-lines.ts'
import { OrderLookups, toTotalsResponse } from '#mock-api/documents/order-lookups.ts'
import type {
  SalesOrder as SalesOrderResponse,
  SalesOrderLine as SalesOrderLineResponse,
  SalesOrderSummary,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { loadAvailable } from '#mock-api/inventory/available-stock.ts'
import type { CreditStanding } from '#mock-api/receivables/credit-standing.ts'
import type { SalesOrder } from '#mock-api/sales/sales-order.ts'
import { listSalesOrderActions } from '#mock-api/sales/sales-order-policy.ts'

interface OrderContext {
  readonly history: readonly HistoryRecord[]
  readonly credit: CreditStanding | undefined
}

const FIELD_NAMES = [
  ['customerId', 'customer'],
  ['warehouseId', 'warehouse'],
  ['deliveryAddress', 'delivery_address'],
  ['expectedOn', 'expected_on'],
] as const

export class SalesOrderView {
  private readonly actor: Actor
  private readonly lookups: OrderLookups
  private readonly available: ReadonlyMap<string, number>

  private constructor(actor: Actor, lookups: OrderLookups, available: ReadonlyMap<string, number>) {
    this.actor = actor
    this.lookups = lookups
    this.available = available
  }

  static async load(database: Database, actor: Actor): Promise<SalesOrderView> {
    return new SalesOrderView(actor, await OrderLookups.load(database), await loadAvailable(database))
  }

  toSummary(order: SalesOrder): SalesOrderSummary {
    const props = order.toProps()
    return {
      id: props.id,
      number: props.number,
      status: props.status,
      delivery_status: order.deliveryStatus,
      customer: this.lookups.toReference(props.customerId),
      warehouse: this.lookups.toReference(props.warehouseId),
      ordered_on: props.orderedOn,
      expected_on: props.expectedOn,
      created_by: this.lookups.toReference(props.createdBy),
      created_at: props.createdAt,
      total: order.totals.total.amount,
    }
  }

  toDetails(order: SalesOrder, { history, credit }: OrderContext): SalesOrderResponse {
    const { version, note, lines, customerId, deliveryAddress, status, warehouseId } = order.toProps()
    const { products, names } = this.lookups
    return {
      ...this.toSummary(order),
      customer_contact: this.lookups.contactOf(customerId),
      delivery_address: deliveryAddress,
      version,
      note,
      lines: lines.flatMap((line) =>
        this.toLine(line, status === 'draft' ? `${warehouseId}/${line.productId}` : undefined),
      ),
      totals: toTotalsResponse(order.totals),
      ...(credit &&
        this.actor.can('receivable.read') && {
          credit: { ...credit.figures, excess: credit.excessOf(order.totals.total.amount) },
        }),
      history: toHistoryEntries(history, {
        names,
        fields: new Map([...FIELD_NAMES, ...[...products].map(([id, { sku }]) => [id, sku] as const)]),
      }),
      allowed_actions: listSalesOrderActions(this.actor, order, { available: this.available, credit }),
    }
  }

  private toLine(line: OrderLine, place: string | undefined): SalesOrderLineResponse[] {
    const product = this.lookups.products.get(line.productId)
    if (!product) return []
    return [
      {
        product,
        unit: this.lookups.toReference(line.unitId),
        units: this.lookups.unitsOf(line.productId),
        factor: line.factor,
        quantity: line.quantity,
        ordered: orderedQty(line),
        delivered: line.doneQty,
        open: openQty(line),
        unit_price: line.unitPrice,
        discount_percent: line.discountPercent,
        vat_percent: line.vatPercent,
        amount: priceLine(line).amount,
        ...(place && { available: this.available.get(place) ?? 0 }),
      },
    ]
  }
}
