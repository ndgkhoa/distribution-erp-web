import type { EntityTable, Table } from 'dexie'
import { Dexie } from 'dexie'

import type { ProductImageRecord, ProductRecord } from '#mock-api/catalog/product-record.ts'
import type { HistoryRecord } from '#mock-api/documents/document-history.ts'
import type { DocumentSequence } from '#mock-api/documents/document-numbers.ts'
import type { IdempotencyRecord } from '#mock-api/documents/idempotency.ts'
import type { SessionRecord, UserRecord } from '#mock-api/identity/identity-records.ts'
import type { StockBalanceProps } from '#mock-api/inventory/stock-balance.ts'
import type { StockCountProps } from '#mock-api/inventory/stock-count.ts'
import type { StockMovementRecord } from '#mock-api/inventory/stock-movement-record.ts'
import type { StockTransferProps } from '#mock-api/inventory/stock-transfer.ts'
import type { PartnerRecord } from '#mock-api/partners/partner-record.ts'
import type { GoodsReceiptProps } from '#mock-api/purchasing/goods-receipt.ts'
import type { PurchaseOrderProps } from '#mock-api/purchasing/purchase-order.ts'
import type { PaymentProps } from '#mock-api/receivables/payment.ts'
import type { DeliveryProps } from '#mock-api/sales/delivery.ts'
import type { SalesOrderProps } from '#mock-api/sales/sales-order.ts'
import type { CompanySettingsRecord } from '#mock-api/settings/company-settings-record.ts'
import type { ReferenceRecord } from '#mock-api/settings/reference-record.ts'
import type { VatCategoryRecord, VatRateRecord } from '#mock-api/settings/vat-record.ts'
import type { WarehouseRecord } from '#mock-api/settings/warehouse-record.ts'

const SCHEMA_VERSION = 20

export class Database {
  readonly users: Table<UserRecord, string>
  readonly sessions: Table<SessionRecord, string>
  readonly warehouses: Table<WarehouseRecord, string>
  readonly categories: Table<ReferenceRecord, string>
  readonly units: Table<ReferenceRecord, string>
  readonly vatCategories: Table<VatCategoryRecord, string>
  readonly vatRates: Table<VatRateRecord, string>
  readonly companySettings: Table<CompanySettingsRecord, string>
  readonly products: Table<ProductRecord, string>
  readonly productImages: Table<ProductImageRecord, string>
  readonly partners: Table<PartnerRecord, string>
  readonly stockBalances: Table<StockBalanceProps, [string, string]>
  readonly stockMovements: EntityTable<StockMovementRecord, 'id'>
  readonly stockCounts: Table<StockCountProps, string>
  readonly stockTransfers: Table<StockTransferProps, string>
  readonly purchaseOrders: Table<PurchaseOrderProps, string>
  readonly goodsReceipts: Table<GoodsReceiptProps, string>
  readonly deliveries: Table<DeliveryProps, string>
  readonly salesOrders: Table<SalesOrderProps, string>
  readonly payments: Table<PaymentProps, string>
  readonly sequences: Table<DocumentSequence, string>
  readonly idempotency: Table<IdempotencyRecord, string>
  readonly history: EntityTable<HistoryRecord, 'id'>
  private readonly dexie: Dexie

  constructor(name: string) {
    this.dexie = new Dexie(name)
    this.dexie
      .version(SCHEMA_VERSION)
      .stores({
        users: 'id, &email',
        sessions: 'id, &accessTokenHash, &refreshTokenHash, userId',
        warehouses: 'id, &code',
        categories: 'id',
        units: 'id',
        vatCategories: 'id',
        vatRates: 'id, categoryId, validFrom',
        companySettings: 'id',
        products: 'id, categoryId',
        productImages: 'id',
        partners: 'id',
        stockBalances: '[warehouseId+productId], productId',
        stockMovements: '++id, documentId, productId, warehouseId',
        stockCounts: 'id, &number, warehouseId',
        stockTransfers: 'id, &number',
        purchaseOrders: 'id, &number',
        goodsReceipts: 'id, &number, orderId',
        salesOrders: 'id, &number, customerId',
        deliveries: 'id, &number, orderId, customerId',
        payments: 'id, &number, customerId',
        sequences: 'id',
        idempotency: 'id',
        history: '++id, documentId',
      })
      .upgrade((transaction) =>
        Promise.all(this.dexie.tables.map(({ name: table }) => transaction.table(table).clear())),
      )
    this.users = this.dexie.table('users')
    this.sessions = this.dexie.table('sessions')
    this.warehouses = this.dexie.table('warehouses')
    this.categories = this.dexie.table('categories')
    this.units = this.dexie.table('units')
    this.vatCategories = this.dexie.table('vatCategories')
    this.vatRates = this.dexie.table('vatRates')
    this.companySettings = this.dexie.table('companySettings')
    this.products = this.dexie.table('products')
    this.productImages = this.dexie.table('productImages')
    this.partners = this.dexie.table('partners')
    this.stockBalances = this.dexie.table('stockBalances')
    this.stockMovements = this.dexie.table('stockMovements')
    this.stockCounts = this.dexie.table('stockCounts')
    this.stockTransfers = this.dexie.table('stockTransfers')
    this.purchaseOrders = this.dexie.table('purchaseOrders')
    this.goodsReceipts = this.dexie.table('goodsReceipts')
    this.deliveries = this.dexie.table('deliveries')
    this.salesOrders = this.dexie.table('salesOrders')
    this.payments = this.dexie.table('payments')
    this.sequences = this.dexie.table('sequences')
    this.idempotency = this.dexie.table('idempotency')
    this.history = this.dexie.table('history')
  }

  async clear(): Promise<void> {
    await this.transact(async () => {
      await Promise.all(this.dexie.tables.map((table) => table.clear()))
    })
  }

  async transact<Result>(work: () => Promise<Result>): Promise<Result> {
    return this.dexie.transaction('rw', this.dexie.tables, async () => work())
  }
}
