import type { Clock } from '#kernel/clock.ts'
import { ProductService } from '#mock-api/catalog/product-service.ts'
import type { Database } from '#mock-api/database.ts'
import type { Permission, SearchHit, SearchKind } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { StockCountService } from '#mock-api/inventory/stock-count-service.ts'
import { StockTransferService } from '#mock-api/inventory/stock-transfer-service.ts'
import { PartnerService } from '#mock-api/partners/partner-service.ts'
import { GoodsReceiptService } from '#mock-api/purchasing/goods-receipt-service.ts'
import { PurchaseOrderService } from '#mock-api/purchasing/purchase-order-service.ts'
import { PaymentService } from '#mock-api/receivables/payment-service.ts'
import { DeliveryService } from '#mock-api/sales/delivery-service.ts'
import { SalesOrderService } from '#mock-api/sales/sales-order-service.ts'

type Finding = Omit<SearchHit, 'kind'>

interface SearchSource {
  readonly kind: SearchKind
  readonly anyOf: readonly Permission[]
  readonly find: (actor: Actor, q: string) => Promise<Finding[]>
}

const FIRST_PAGE = { page: 1, page_size: 5 } as const

export class SearchService {
  private readonly sources: readonly SearchSource[]

  constructor(database: Database, clock: Clock) {
    this.sources = [
      ...createRecordSources(database),
      ...createOrderSources(database, clock),
      ...createStockSources(database, clock),
    ]
  }

  async search(actor: Actor, q: string): Promise<SearchHit[]> {
    const sources = this.sources.filter(({ anyOf }) => anyOf.some((permission) => actor.can(permission)))
    const found = await Promise.all(
      sources.map(async ({ kind, find }) => (await find(actor, q)).map((finding) => ({ kind, ...finding }))),
    )
    return found.flat()
  }
}

function createRecordSources(database: Database): SearchSource[] {
  const products = new ProductService(database)
  const partners = new PartnerService(database)
  return [
    {
      kind: 'product',
      anyOf: ['product.read'],
      find: async (actor, q) => {
        const { items } = await products.list(actor, { ...FIRST_PAGE, q, sort: 'name' })
        return items.map(({ id, name, sku }) => ({ id, title: name, detail: sku }))
      },
    },
    {
      kind: 'partner',
      anyOf: ['partner.customer', 'partner.supplier'],
      find: async (actor, q) => {
        const { items } = await partners.list(actor, { ...FIRST_PAGE, q, sort: 'name' })
        return items.map(({ id, name, tax_code, phone }) => ({
          id,
          title: name,
          detail: tax_code ?? phone ?? '',
        }))
      },
    },
  ]
}

function createOrderSources(database: Database, clock: Clock): SearchSource[] {
  const purchases = new PurchaseOrderService(database, clock)
  const receipts = new GoodsReceiptService(database, clock)
  const sales = new SalesOrderService(database, clock)
  const deliveries = new DeliveryService(database, clock)
  const payments = new PaymentService(database, clock)
  return [
    {
      kind: 'purchase_order',
      anyOf: ['purchase.read'],
      find: async (actor, q) => {
        const { items } = await purchases.list(actor, { ...FIRST_PAGE, q })
        return items.map(({ id, number, supplier }) => ({ id, title: number, detail: supplier.name }))
      },
    },
    {
      kind: 'goods_receipt',
      anyOf: ['purchase.read'],
      find: async (actor, q) => {
        const { items } = await receipts.list(actor, { ...FIRST_PAGE, q })
        return items.map(({ id, number, supplier }) => ({ id, title: number, detail: supplier.name }))
      },
    },
    {
      kind: 'sales_order',
      anyOf: ['sale.read'],
      find: async (actor, q) => {
        const { items } = await sales.list(actor, { ...FIRST_PAGE, q })
        return items.map(({ id, number, customer }) => ({ id, title: number, detail: customer.name }))
      },
    },
    {
      kind: 'delivery',
      anyOf: ['sale.read'],
      find: async (actor, q) => {
        const { items } = await deliveries.list(actor, { ...FIRST_PAGE, q })
        return items.map(({ id, number, customer }) => ({ id, title: number, detail: customer.name }))
      },
    },
    {
      kind: 'payment',
      anyOf: ['payment.read'],
      find: async (actor, q) => {
        const { items } = await payments.list(actor, { ...FIRST_PAGE, q })
        return items.map(({ id, number, customer }) => ({ id, title: number, detail: customer.name }))
      },
    },
  ]
}

function createStockSources(database: Database, clock: Clock): SearchSource[] {
  const transfers = new StockTransferService(database, clock)
  const counts = new StockCountService(database, clock)
  return [
    {
      kind: 'stock_transfer',
      anyOf: ['stock.transfer'],
      find: async (actor, q) => {
        const { items } = await transfers.list(actor, { ...FIRST_PAGE, q })
        return items.map(({ id, number, from_warehouse, to_warehouse }) => ({
          id,
          title: number,
          detail: `${from_warehouse.name} → ${to_warehouse.name}`,
        }))
      },
    },
    {
      kind: 'stock_count',
      anyOf: ['stock.count', 'stock.count.approve'],
      find: async (actor, q) => {
        const { items } = await counts.list(actor, { ...FIRST_PAGE, q })
        return items.map(({ id, number, warehouse }) => ({ id, title: number, detail: warehouse.name }))
      },
    },
  ]
}
