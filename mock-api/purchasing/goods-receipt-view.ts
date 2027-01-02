import type { Database } from '#mock-api/database.ts'
import type { HistoryRecord } from '#mock-api/documents/document-history.ts'
import { toHistoryEntries } from '#mock-api/documents/document-view.ts'
import { openQty, orderedQty } from '#mock-api/documents/order-lines.ts'
import type {
  GoodsReceipt as GoodsReceiptResponse,
  GoodsReceiptSummary,
  NamedReference,
  StockProduct,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { loadStockProducts } from '#mock-api/inventory/stock-view.ts'
import type { GoodsReceipt } from '#mock-api/purchasing/goods-receipt.ts'
import { listReceiptActions } from '#mock-api/purchasing/goods-receipt-policy.ts'
import type { PurchaseOrderProps } from '#mock-api/purchasing/purchase-order.ts'

const FIELD_NAMES = [['deliveryNote', 'delivery_note']] as const

interface ReceiptLookups {
  readonly products: ReadonlyMap<string, StockProduct>
  readonly names: ReadonlyMap<string, string>
  readonly orders: ReadonlyMap<string, PurchaseOrderProps>
}

export class GoodsReceiptView {
  private readonly actor: Actor
  private readonly lookups: ReceiptLookups

  private constructor(actor: Actor, lookups: ReceiptLookups) {
    this.actor = actor
    this.lookups = lookups
  }

  static async load(database: Database, actor: Actor): Promise<GoodsReceiptView> {
    const orders = await database.purchaseOrders.toArray()
    const users = await database.users.toArray()
    const records = [...(await database.warehouses.toArray()), ...(await database.partners.toArray())]
    return new GoodsReceiptView(actor, {
      products: await loadStockProducts(database),
      names: new Map([
        ...records.map(({ id, name }) => [id, name] as const),
        ...users.map(({ id, fullName }) => [id, fullName] as const),
        ...orders.map(({ id, number }) => [id, number] as const),
      ]),
      orders: new Map(orders.map((order) => [order.id, order])),
    })
  }

  toSummary(receipt: GoodsReceipt): GoodsReceiptSummary {
    const props = receipt.toProps()
    return {
      id: props.id,
      number: props.number,
      status: props.status,
      order: this.toReference(props.orderId),
      supplier: this.toReference(props.supplierId),
      warehouse: this.toReference(props.warehouseId),
      delivery_note: props.deliveryNote,
      created_by: this.toReference(props.createdBy),
      created_at: props.createdAt,
      posted_at: props.postedAt,
      line_count: props.lines.length,
    }
  }

  toDetails(receipt: GoodsReceipt, history: readonly HistoryRecord[]): GoodsReceiptResponse {
    const { version, note, rejectedOutcome, lines, orderId } = receipt.toProps()
    const { products, names, orders } = this.lookups
    const orderLines = new Map(orders.get(orderId)?.lines.map((line) => [line.productId, line]))
    const seesCost = this.actor.can('product.cost')
    return {
      ...this.toSummary(receipt),
      version,
      note,
      rejected_outcome: rejectedOutcome,
      lines: lines.flatMap(({ productId, acceptedQty, rejectedQty, value }) => {
        const product = products.get(productId)
        const orderLine = orderLines.get(productId)
        if (!product || !orderLine) return []
        return [
          {
            product,
            ordered: orderedQty(orderLine),
            open: openQty(orderLine),
            accepted: acceptedQty,
            rejected: rejectedQty,
            ...(seesCost && value !== null && { value }),
          },
        ]
      }),
      history: toHistoryEntries(history, {
        names,
        fields: new Map([...FIELD_NAMES, ...[...products].map(([id, { sku }]) => [id, sku] as const)]),
      }),
      allowed_actions: listReceiptActions(this.actor, receipt),
    }
  }

  private toReference(id: string): NamedReference {
    return { id, name: this.lookups.names.get(id) ?? '' }
  }
}
