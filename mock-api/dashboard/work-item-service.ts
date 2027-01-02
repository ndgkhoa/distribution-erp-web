import type { Clock } from '#kernel/clock.ts'
import type { Database } from '#mock-api/database.ts'
import type { Permission, WorkItem, WorkKind } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { StockCountService } from '#mock-api/inventory/stock-count-service.ts'
import { StockService } from '#mock-api/inventory/stock-service.ts'
import { GoodsReceiptService } from '#mock-api/purchasing/goods-receipt-service.ts'
import { PurchaseOrderService } from '#mock-api/purchasing/purchase-order-service.ts'
import { ReceivableService } from '#mock-api/receivables/receivable-service.ts'
import { DeliveryService } from '#mock-api/sales/delivery-service.ts'
import { SalesOrderService } from '#mock-api/sales/sales-order-service.ts'

interface WorkSource {
  readonly kind: WorkKind
  readonly permission: Permission
  readonly count: (actor: Actor) => Promise<{ readonly total: number }>
}

const PAGE = { page: 1, page_size: 1 } as const

export class WorkItemService {
  private readonly sources: readonly WorkSource[]

  constructor(database: Database, clock: Clock) {
    const purchases = new PurchaseOrderService(database, clock)
    const receipts = new GoodsReceiptService(database, clock)
    const sales = new SalesOrderService(database, clock)
    const deliveries = new DeliveryService(database, clock)
    const counts = new StockCountService(database, clock)
    const stock = new StockService(database)
    const receivables = new ReceivableService(database, clock)

    this.sources = [
      {
        kind: 'purchase_orders_to_approve',
        permission: 'purchase.approve',
        count: (actor) => purchases.list(actor, { ...PAGE, status: 'pending_approval' }),
      },
      {
        kind: 'stock_counts_to_approve',
        permission: 'stock.count.approve',
        count: (actor) => counts.list(actor, { ...PAGE, status: 'pending_approval' }),
      },
      {
        kind: 'sales_orders_to_approve_credit',
        permission: 'sale.override',
        count: (actor) => sales.list(actor, { ...PAGE, hold: 'credit' }),
      },
      {
        kind: 'purchase_orders_to_submit',
        permission: 'purchase.create',
        count: (actor) => purchases.list(actor, { ...PAGE, status: 'draft' }),
      },
      {
        kind: 'products_to_buy',
        permission: 'purchase.create',
        count: (actor) => stock.list(actor, { ...PAGE, sort: 'name', level: 'low' }),
      },
      {
        kind: 'purchase_orders_to_receive',
        permission: 'stock.receive',
        count: (actor) => purchases.list(actor, { ...PAGE, status: 'approved' }),
      },
      {
        kind: 'receipts_to_post',
        permission: 'stock.receive',
        count: (actor) => receipts.list(actor, { ...PAGE, status: 'draft' }),
      },
      {
        kind: 'sales_orders_to_confirm',
        permission: 'sale.create',
        count: (actor) => sales.list(actor, { ...PAGE, status: 'draft' }),
      },
      {
        kind: 'sales_orders_to_deliver',
        permission: 'stock.ship',
        count: (actor) => sales.list(actor, { ...PAGE, status: 'confirmed' }),
      },
      {
        kind: 'deliveries_to_post',
        permission: 'stock.ship',
        count: (actor) => deliveries.list(actor, { ...PAGE, status: 'draft' }),
      },
      {
        kind: 'customers_to_remind',
        permission: 'payment.record',
        count: (actor) => receivables.list(actor, { ...PAGE, age: 'overdue' }),
      },
    ]
  }

  async list(actor: Actor): Promise<WorkItem[]> {
    const sources = this.sources.filter(({ permission }) => actor.can(permission))
    return Promise.all(sources.map(async ({ kind, count }) => ({ kind, count: (await count(actor)).total })))
  }
}
