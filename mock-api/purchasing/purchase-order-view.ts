import type { OrderTotals } from '#kernel/pricing.ts'
import { priceLine } from '#kernel/pricing.ts'
import type { Database } from '#mock-api/database.ts'
import type { HistoryRecord } from '#mock-api/documents/document-history.ts'
import { toHistoryEntries } from '#mock-api/documents/document-view.ts'
import type {
  NamedReference,
  OrderTotals as OrderTotalsResponse,
  PurchaseOrder as PurchaseOrderResponse,
  PurchaseOrderLine as PurchaseOrderLineResponse,
  PurchaseOrderSummary,
  StockProduct,
  SupplierContact,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { loadStockProducts } from '#mock-api/inventory/stock-view.ts'
import type { PurchaseOrder } from '#mock-api/purchasing/purchase-order.ts'
import type { PurchaseOrderLine } from '#mock-api/purchasing/purchase-order-lines.ts'
import { openQty, orderedQty } from '#mock-api/purchasing/purchase-order-lines.ts'
import { listOrderActions } from '#mock-api/purchasing/purchase-order-policy.ts'

interface OrderUnit {
  readonly unitId: string
  readonly factor: number
}

interface OrderLookups {
  readonly products: ReadonlyMap<string, StockProduct>
  readonly names: ReadonlyMap<string, string>
  readonly units: ReadonlyMap<string, readonly OrderUnit[]>
  readonly contacts: ReadonlyMap<string, SupplierContact>
}

const FIELD_NAMES = [
  ['supplierId', 'supplier'],
  ['warehouseId', 'warehouse'],
  ['expectedOn', 'expected_on'],
] as const

export class PurchaseOrderView {
  private readonly actor: Actor
  private readonly products: ReadonlyMap<string, StockProduct>
  private readonly names: ReadonlyMap<string, string>
  private readonly units: ReadonlyMap<string, readonly OrderUnit[]>
  private readonly contacts: ReadonlyMap<string, SupplierContact>

  private constructor(actor: Actor, { products, names, units, contacts }: OrderLookups) {
    this.actor = actor
    this.products = products
    this.names = names
    this.units = units
    this.contacts = contacts
  }

  static async load(database: Database, actor: Actor): Promise<PurchaseOrderView> {
    const products = await loadStockProducts(database)
    const users = await database.users.toArray()
    const partners = await database.partners.toArray()
    const records = [
      ...(await database.warehouses.toArray()),
      ...partners,
      ...(await database.units.toArray()),
    ]
    const names = new Map([
      ...records.map(({ id, name }) => [id, name] as const),
      ...users.map(({ id, fullName }) => [id, fullName] as const),
    ])
    const units = new Map(
      (await database.products.toArray()).map(({ id, baseUnitId, conversions }) => [
        id,
        [{ unitId: baseUnitId, factor: 1 }, ...conversions],
      ]),
    )
    const contacts = new Map(
      partners.map(({ id, taxCode, phone, billingAddress }) => [
        id,
        { tax_code: taxCode, phone, address: billingAddress },
      ]),
    )
    return new PurchaseOrderView(actor, { products, names, units, contacts })
  }

  private get seesCost(): boolean {
    return this.actor.can('product.cost')
  }

  nameOf(id: string): string {
    return this.names.get(id) ?? ''
  }

  toSummary(order: PurchaseOrder): PurchaseOrderSummary {
    return { ...this.toHeader(order), ...(this.seesCost && { total: order.totals.total.amount }) }
  }

  toDetails(order: PurchaseOrder, history: readonly HistoryRecord[]): PurchaseOrderResponse {
    const { version, note, lines, supplierId } = order.toProps()
    return {
      ...this.toHeader(order),
      supplier_contact: this.contacts.get(supplierId) ?? { tax_code: null, phone: null, address: '' },
      version,
      note,
      lines: lines.flatMap((line) => this.toLine(line)),
      ...(this.seesCost && { totals: toTotals(order.totals) }),
      history: toHistoryEntries(this.readable(history), {
        users: this.names,
        fields: new Map([...FIELD_NAMES, ...[...this.products].map(([id, { sku }]) => [id, sku] as const)]),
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
      supplier: this.toReference(props.supplierId),
      warehouse: this.toReference(props.warehouseId),
      ordered_on: props.orderedOn,
      expected_on: props.expectedOn,
      created_by: this.toReference(props.createdBy),
      created_at: props.createdAt,
    }
  }

  private toLine(line: PurchaseOrderLine): PurchaseOrderLineResponse[] {
    const product = this.products.get(line.productId)
    if (!product) return []
    return [
      {
        product,
        unit: this.toReference(line.unitId),
        units: (this.units.get(line.productId) ?? []).map(({ unitId, factor }) => ({
          unit: this.toReference(unitId),
          factor,
        })),
        factor: line.factor,
        quantity: line.quantity,
        ordered: orderedQty(line),
        received: line.receivedQty,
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
      changes: (entry.changes ?? [])
        .filter(({ field }) => this.seesCost || field !== 'total')
        .map(({ field, from, to }) => ({ field, from: this.toName(from), to: this.toName(to) })),
    }))
  }

  private toName(value: string | number | null): string | number | null {
    return typeof value === 'string' ? (this.names.get(value) ?? value) : value
  }

  private toReference(id: string): NamedReference {
    return { id, name: this.nameOf(id) }
  }
}

function toTotals({ net, vat, total, vatByRate }: OrderTotals): OrderTotalsResponse {
  return {
    net: net.amount,
    vat: vat.amount,
    total: total.amount,
    vat_by_rate: vatByRate.map((rate) => ({
      percent: rate.percent,
      base: rate.base.amount,
      vat: rate.vat.amount,
    })),
  }
}
