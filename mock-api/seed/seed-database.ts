import type { Database } from '#mock-api/database.ts'
import { hashPassword } from '#mock-api/identity/password.ts'
import { SampleCalendar } from '#mock-api/seed/sample-calendar.ts'
import { writeSampleDeliveries } from '#mock-api/seed/sample-deliveries.ts'
import { writeSampleOrders } from '#mock-api/seed/sample-orders.ts'
import { SAMPLE_PARTNERS } from '#mock-api/seed/sample-partners.ts'
import { writeSamplePayments } from '#mock-api/seed/sample-payments.ts'
import { SAMPLE_PRODUCT_IMAGES, SAMPLE_PRODUCTS } from '#mock-api/seed/sample-products.ts'
import { writeSampleReceipts } from '#mock-api/seed/sample-receipts.ts'
import { writeSampleSales } from '#mock-api/seed/sample-sales.ts'
import {
  SAMPLE_CATEGORIES,
  SAMPLE_COMPANY_SETTINGS,
  SAMPLE_UNITS,
  SAMPLE_VAT_CATEGORIES,
  SAMPLE_VAT_RATES,
} from '#mock-api/seed/sample-settings.ts'
import { postSampleStock } from '#mock-api/seed/sample-stock.ts'
import { writeHeldSale, writeSampleTrade } from '#mock-api/seed/sample-trade.ts'
import { postSampleTransfers } from '#mock-api/seed/sample-transfers.ts'
import { SAMPLE_PASSWORD, SAMPLE_USERS } from '#mock-api/seed/sample-users.ts'
import { SAMPLE_WAREHOUSES } from '#mock-api/seed/sample-warehouses.ts'

interface SampleOptions {
  readonly calendar: SampleCalendar
  readonly hasPastTrade: boolean
}

export const FIXED_SAMPLE: SampleOptions = { calendar: new SampleCalendar(), hasPastTrade: false }

export async function seedDatabase(
  database: Database,
  { calendar, hasPastTrade }: SampleOptions,
): Promise<void> {
  if ((await database.users.count()) > 0) return
  const passwordHash = await hashPassword(SAMPLE_PASSWORD)

  await database.transact(async () => {
    await database.warehouses.bulkPut(SAMPLE_WAREHOUSES)
    await database.categories.bulkPut(SAMPLE_CATEGORIES)
    await database.units.bulkPut(SAMPLE_UNITS)
    await database.vatCategories.bulkPut(SAMPLE_VAT_CATEGORIES)
    await database.vatRates.bulkPut(SAMPLE_VAT_RATES)
    await database.companySettings.put(SAMPLE_COMPANY_SETTINGS)
    await database.productImages.bulkPut(SAMPLE_PRODUCT_IMAGES)
    await database.products.bulkPut(SAMPLE_PRODUCTS)
    await database.partners.bulkPut(SAMPLE_PARTNERS)
    await database.users.bulkPut(
      SAMPLE_USERS.map((user) => ({ ...user, passwordHash, isPasswordTemporary: false, isLocked: false })),
    )
    await postSampleStock(database, calendar)
    if (hasPastTrade) await writeSampleTrade(database, calendar)
    await postSampleTransfers(database, calendar)
    const [purchaseId = ''] = await writeSampleOrders(database, calendar)
    await writeSampleReceipts(database, calendar, purchaseId)
    const [saleId = ''] = await writeSampleSales(database, calendar)
    await writeSampleDeliveries(database, calendar, saleId)
    await writeSamplePayments(database, { calendar, hasPastTrade })
    if (hasPastTrade) await writeHeldSale(database, calendar)
  })
}
