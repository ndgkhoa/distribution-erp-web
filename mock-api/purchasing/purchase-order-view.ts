import { priceLine } from '#kernel/pricing.ts'
import type { Database } from '#mock-api/database.ts'
import type { HistoryChange, HistoryRecord } from '#mock-api/documents/document-history.ts'
import { toHistoryEntries } from '#mock-api/documents/document-view.ts'
import type { OrderLine } from '#mock-api/documents/order-lines.ts'
import { openQty, orderedQty } from '#mock-api/documents/order-lines.ts'
import { OrderLookups, toTotalsResponse } from '#mock-api/documents/order-lookups.ts'
import type {
  PurchaseOrder as PurchaseOrderResponse,
  PurchaseOrderLine as PurchaseOrderLineResponse,
  PurchaseOrderSummary,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { PurchaseOrder } from '#mock-api/purchasing/purchase-order.ts'
import { listOrderActions } from '#mock-api/purchasing/purchase-order-policy.ts'

const FIELD_NAMES = [
  ['supplierId', 'supplier'],
  ['warehouseId', 'warehouse'],
  ['expectedOn', 'expected_on'],
] as const

export class PurchaseOrderView {
  private readonly actor: Actor
  private readonly lookups: OrderLookups

  private constructor(actor: Actor, lookups: OrderLookups) {
    this.actor = actor
    this.lookups = lookups
  }

  static async load(database: Database, actor: Actor): Promise<PurchaseOrderView> {
    return new PurchaseOrderView(actor, await OrderLookups.load(database))
  }

  private get seesCost(): boolean {
    return this.actor.can('product.cost')
  }

  nameOf(id: string): string {
    return this.lookups.nameOf(id)
  }

  toSummary(order: PurchaseOrder): PurchaseOrderSummary {
    return { ...this.toHeader(order), ...(this.seesCost && { total: order.totals.total.amount }) }
  }

  toDetails(order: PurchaseOrder, history: readonly HistoryRecord[]): PurchaseOrderResponse {
    const { version, note, lines, supplierId } = order.toProps()
    return {
      ...this.toHeader(order),
      supplier_contact: this.lookups.contactOf(supplierId),
      version,
      note,
      lines: lines.flatMap((line) => this.toLine(line)),
      ...(this.seesCost && { totals: toTotalsResponse(order.totals) }),
      history: toHistoryEntries(this.readable(history), {
        names: this.lookups.names,
        fields: new Map([
          ...FIELD_NAMES,
          ...[...this.lookups.products].map(([id, { sku }]) => [id, sku] as const),
        ]),
      }),
      allowed_actions: listOrderActions(this.actor, order),
    }
  }

  private toHeader(order: PurchaseOrder): Omit<PurchaseOrderSummary, 'total'> {
    const props = order.toProps()
    return {
      id: props.id,
      number: props.number,
      status: props.status,
      receipt_status: order.receiptStatus,
      supplier: this.lookups.toReference(props.supplierId),
      warehouse: this.lookups.toReference(props.warehouseId),
      ordered_on: props.orderedOn,
      expected_on: props.expectedOn,
      created_by: this.lookups.toReference(props.createdBy),
      created_at: props.createdAt,
    }
  }

  private toLine(line: OrderLine): PurchaseOrderLineResponse[] {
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
        received: line.doneQty,
        open: openQty(line),
        vat_percent: line.vatPercent,
        ...(this.seesCost && {
          unit_price: line.unitPrice,
          discount_percent: line.discountPercent,
          amount: priceLine(line).amount,
        }),
      },
    ]
  }

  private readable(history: readonly HistoryRecord[]): HistoryRecord[] {
    return history.map((entry) => ({
      ...entry,
      changes: (entry.changes ?? []).filter((change) => this.seesCost || !isCost(change)),
    }))
  }
}

function isCost({ field, attribute }: HistoryChange): boolean {
  return field === 'total' || attribute === 'unit_price' || attribute === 'discount_percent'
}
