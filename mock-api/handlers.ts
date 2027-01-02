import type { HttpHandler } from 'msw/http'

import type { Clock } from '#kernel/clock.ts'
import { createProductHandlers } from '#mock-api/catalog/product-handlers.ts'
import { createProductImageHandlers } from '#mock-api/catalog/product-image-handlers.ts'
import { ProductImageService } from '#mock-api/catalog/product-image-service.ts'
import { ProductService } from '#mock-api/catalog/product-service.ts'
import { isCategoryUsed, isUnitUsed } from '#mock-api/catalog/product-usage.ts'
import { createDashboardHandlers } from '#mock-api/dashboard/dashboard-handlers.ts'
import { DashboardService } from '#mock-api/dashboard/dashboard-service.ts'
import { WorkItemService } from '#mock-api/dashboard/work-item-service.ts'
import type { Database } from '#mock-api/database.ts'
import { createProfileHandlers } from '#mock-api/identity/profile-handlers.ts'
import { ProfileService } from '#mock-api/identity/profile-service.ts'
import { createSessionHandlers } from '#mock-api/identity/session-handlers.ts'
import { SessionService } from '#mock-api/identity/session-service.ts'
import { createUserHandlers } from '#mock-api/identity/user-handlers.ts'
import { UserService } from '#mock-api/identity/user-service.ts'
import { createStockCountHandlers } from '#mock-api/inventory/stock-count-handlers.ts'
import { StockCountOpener } from '#mock-api/inventory/stock-count-opener.ts'
import { StockCountService } from '#mock-api/inventory/stock-count-service.ts'
import { createStockHandlers } from '#mock-api/inventory/stock-handlers.ts'
import { StockMovementService } from '#mock-api/inventory/stock-movement-service.ts'
import { StockService } from '#mock-api/inventory/stock-service.ts'
import { StockTransferCreator } from '#mock-api/inventory/stock-transfer-creator.ts'
import { createStockTransferHandlers } from '#mock-api/inventory/stock-transfer-handlers.ts'
import { StockTransferService } from '#mock-api/inventory/stock-transfer-service.ts'
import { createPartnerHandlers } from '#mock-api/partners/partner-handlers.ts'
import { PartnerService } from '#mock-api/partners/partner-service.ts'
import { GoodsReceiptCreator } from '#mock-api/purchasing/goods-receipt-creator.ts'
import { createGoodsReceiptHandlers } from '#mock-api/purchasing/goods-receipt-handlers.ts'
import { GoodsReceiptService } from '#mock-api/purchasing/goods-receipt-service.ts'
import { PurchaseOrderCreator } from '#mock-api/purchasing/purchase-order-creator.ts'
import { createPurchaseOrderHandlers } from '#mock-api/purchasing/purchase-order-handlers.ts'
import { PurchaseOrderService } from '#mock-api/purchasing/purchase-order-service.ts'
import { PaymentCreator } from '#mock-api/receivables/payment-creator.ts'
import { createPaymentHandlers } from '#mock-api/receivables/payment-handlers.ts'
import { PaymentService } from '#mock-api/receivables/payment-service.ts'
import { createReceivableHandlers } from '#mock-api/receivables/receivable-handlers.ts'
import { ReceivableService } from '#mock-api/receivables/receivable-service.ts'
import { DeliveryCreator } from '#mock-api/sales/delivery-creator.ts'
import { createDeliveryHandlers } from '#mock-api/sales/delivery-handlers.ts'
import { DeliveryService } from '#mock-api/sales/delivery-service.ts'
import { SalesOrderCreator } from '#mock-api/sales/sales-order-creator.ts'
import { createSalesOrderHandlers } from '#mock-api/sales/sales-order-handlers.ts'
import { SalesOrderService } from '#mock-api/sales/sales-order-service.ts'
import { createSearchHandlers } from '#mock-api/search/search-handlers.ts'
import { SearchService } from '#mock-api/search/search-service.ts'
import { createCompanySettingsHandlers } from '#mock-api/settings/company-settings-handlers.ts'
import { CompanySettingsService } from '#mock-api/settings/company-settings-service.ts'
import { createReferenceHandlers } from '#mock-api/settings/reference-handlers.ts'
import { ReferenceService } from '#mock-api/settings/reference-service.ts'
import { createVatHandlers } from '#mock-api/settings/vat-handlers.ts'
import { VatService } from '#mock-api/settings/vat-service.ts'
import { createWarehouseHandlers } from '#mock-api/settings/warehouse-handlers.ts'
import { WarehouseService } from '#mock-api/settings/warehouse-service.ts'
import { createHealthHandlers } from '#mock-api/system/health-handlers.ts'
import { createUnknownEndpointHandlers } from '#mock-api/system/unknown-endpoint-handlers.ts'

export function createHandlers(database: Database, clock: Clock): HttpHandler[] {
  const sessions = new SessionService(database, clock)
  const profiles = new ProfileService(database)
  const users = new UserService(database)
  const categories = new ReferenceService(database, database.categories, isCategoryUsed)
  const units = new ReferenceService(database, database.units, isUnitUsed)

  return [
    ...createHealthHandlers(),
    ...createSessionHandlers(sessions),
    ...createProfileHandlers(sessions, profiles),
    ...createUserHandlers(sessions, users),
    ...createWarehouseHandlers(sessions, new WarehouseService(database)),
    ...createReferenceHandlers(sessions, '/v1/categories', categories),
    ...createReferenceHandlers(sessions, '/v1/units', units),
    ...createVatHandlers(sessions, new VatService(database, clock)),
    ...createCompanySettingsHandlers(sessions, new CompanySettingsService(database)),
    ...createProductHandlers(sessions, new ProductService(database)),
    ...createProductImageHandlers(sessions, new ProductImageService(database)),
    ...createPartnerHandlers(sessions, new PartnerService(database)),
    ...createStockHandlers(sessions, {
      stock: new StockService(database),
      movements: new StockMovementService(database),
    }),
    ...createStockCountHandlers(sessions, {
      opener: new StockCountOpener(database, clock),
      counts: new StockCountService(database, clock),
    }),
    ...createStockTransferHandlers(sessions, {
      creator: new StockTransferCreator(database, clock),
      transfers: new StockTransferService(database, clock),
    }),
    ...createPurchaseOrderHandlers(sessions, {
      creator: new PurchaseOrderCreator(database, clock),
      orders: new PurchaseOrderService(database, clock),
    }),
    ...createGoodsReceiptHandlers(sessions, {
      creator: new GoodsReceiptCreator(database, clock),
      receipts: new GoodsReceiptService(database, clock),
    }),
    ...createSalesOrderHandlers(sessions, {
      creator: new SalesOrderCreator(database, clock),
      orders: new SalesOrderService(database, clock),
    }),
    ...createDeliveryHandlers(sessions, {
      creator: new DeliveryCreator(database, clock),
      deliveries: new DeliveryService(database, clock),
    }),
    ...createPaymentHandlers(sessions, {
      creator: new PaymentCreator(database, clock),
      payments: new PaymentService(database, clock),
    }),
    ...createReceivableHandlers(sessions, new ReceivableService(database, clock)),
    ...createDashboardHandlers(sessions, {
      dashboard: new DashboardService(database, clock),
      workItems: new WorkItemService(database, clock),
    }),
    ...createSearchHandlers(sessions, new SearchService(database, clock)),
    ...createUnknownEndpointHandlers(),
  ]
}
