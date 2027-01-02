import type { Database } from '#mock-api/database.ts'
import type { SampleCalendar } from '#mock-api/seed/sample-calendar.ts'
import { writeSampleDelivery } from '#mock-api/seed/sample-deliveries.ts'
import { writeSampleOrder } from '#mock-api/seed/sample-orders.ts'
import { SAMPLE_PRODUCTS } from '#mock-api/seed/sample-products.ts'
import { writeSampleReceipt } from '#mock-api/seed/sample-receipts.ts'
import { writeSampleSale } from '#mock-api/seed/sample-sales.ts'

type Cartons = Readonly<Record<string, number>>

interface PastSale {
  readonly daysAgo: number
  readonly customerId: string
  readonly cartons: Cartons
}

interface SaleWeek {
  readonly week: number
  readonly start: number
}

const WAREHOUSE_ID = 'wh-hcm'
const CARTON_ID = 'unit-carton'
const WEEK_STARTS = [60, 53, 46, 39, 32, 25, 16, 9]
const FIRST_SALE_DAY = 2
const LAST_SALE_DAY = 6
const FEWEST_CARTONS = 3
const CARTON_SPREAD = 9
const RANDOM_FACTOR = 48_271
const RANDOM_LIMIT = 2_147_483_647
const CUSTOMER_STEP = 5
const CUSTOMER_IDS = [8, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21].map((index) => `partner-${index}`)
const BASKETS = [
  { supplierId: 'partner-1', skus: ['du-002', 'du-005', 'du-006'] },
  { supplierId: 'partner-3', skus: ['su-001', 'su-005'] },
  { supplierId: 'partner-2', skus: ['tp-004', 'tp-006'] },
  { supplierId: 'partner-5', skus: ['gd-002', 'gd-005'] },
] as const

export async function writeSampleTrade(database: Database, calendar: SampleCalendar): Promise<void> {
  const random = createRandom()
  for (const [week, start] of WEEK_STARTS.entries()) {
    const baskets = [BASKETS[week % BASKETS.length], BASKETS[(week + 1) % BASKETS.length]].flatMap(
      (basket) => basket ?? [],
    )
    const sales = planSales(
      { week, start },
      baskets.flatMap(({ skus }) => skus),
      random,
    )
    for (const { supplierId, skus } of baskets) {
      await buy(database, calendar, { supplierId, start, cartons: sumCartons(sales, skus) })
    }
    for (const sale of sales) await sell(database, calendar, sale)
  }
}

export async function writeHeldSale(database: Database, calendar: SampleCalendar): Promise<void> {
  await writeSampleSale(database, calendar, {
    customerId: 'partner-20',
    warehouseId: WAREHOUSE_ID,
    createdBy: 'user-sales',
    orderedOn: calendar.daysAgo(0),
    expectedOn: calendar.daysAgo(0),
    isConfirmed: false,
    cartons: { 'product-gv-004': 3 },
  })
}

function planSales(
  { week, start }: SaleWeek,
  skus: readonly string[],
  random: (limit: number) => number,
): PastSale[] {
  return Array.from({ length: LAST_SALE_DAY - FIRST_SALE_DAY + 1 }, (_, index) => ({
    daysAgo: start - FIRST_SALE_DAY - index,
    customerId: CUSTOMER_IDS[(week * CUSTOMER_STEP + index) % CUSTOMER_IDS.length] ?? 'partner-8',
    cartons: Object.fromEntries(
      skus
        .filter((_sku, position) => position === index % skus.length || random(2) === 0)
        .map((sku) => [`product-${sku}`, FEWEST_CARTONS + random(CARTON_SPREAD)]),
    ),
  }))
}

async function buy(
  database: Database,
  calendar: SampleCalendar,
  purchase: { readonly supplierId: string; readonly start: number; readonly cartons: Cartons },
): Promise<void> {
  const { supplierId, start, cartons } = purchase
  const receivedOn = calendar.daysAgo(start - 1)
  const orderId = await writeSampleOrder(database, calendar, {
    supplierId,
    warehouseId: WAREHOUSE_ID,
    orderedOn: calendar.daysAgo(start),
    expectedOn: receivedOn,
    progress: 'approved',
    discountPercent: 0,
    cartons,
  })
  await writeSampleReceipt(database, calendar, {
    orderId,
    order: { supplierId, warehouseId: WAREHOUSE_ID, quarantineId: `${WAREHOUSE_ID}-quarantine` },
    deliveryNote: null,
    createdAt: `${receivedOn}T02:30:00Z`,
    postedAt: `${receivedOn}T03:10:00Z`,
    lines: toQuantities(cartons).map(({ productId, quantity }) => ({
      productId,
      acceptedQty: quantity,
      rejectedQty: 0,
    })),
  })
}

async function sell(database: Database, calendar: SampleCalendar, sale: PastSale): Promise<void> {
  const { customerId, cartons } = sale
  const day = calendar.daysAgo(sale.daysAgo)
  const createdBy = 'user-sales'
  const orderId = await writeSampleSale(database, calendar, {
    customerId,
    warehouseId: WAREHOUSE_ID,
    createdBy,
    orderedOn: day,
    expectedOn: day,
    isConfirmed: true,
    cartons,
  })
  await writeSampleDelivery(database, calendar, {
    orderId,
    order: { customerId, warehouseId: WAREHOUSE_ID, salespersonId: createdBy },
    recipient: null,
    createdAt: `${day}T06:40:00Z`,
    postedAt: `${day}T08:15:00Z`,
    lines: toQuantities(cartons),
  })
}

function sumCartons(sales: readonly PastSale[], skus: readonly string[]): Cartons {
  const totals = skus.map((sku) => {
    const id = `product-${sku}`
    return [id, sales.reduce((sum, { cartons }) => sum + (cartons[id] ?? 0), 0)] as const
  })
  return Object.fromEntries(totals.filter(([, total]) => total > 0))
}

function toQuantities(cartons: Cartons): { productId: string; quantity: number }[] {
  return Object.entries(cartons).map(([productId, count]) => {
    const product = SAMPLE_PRODUCTS.find(({ id }) => id === productId)
    const factor = product?.conversions.find(({ unitId }) => unitId === CARTON_ID)?.factor ?? 1
    return { productId, quantity: count * factor }
  })
}

function createRandom(): (limit: number) => number {
  let seed = 11
  return (limit) => {
    seed = (seed * RANDOM_FACTOR) % RANDOM_LIMIT
    return Math.floor((seed / RANDOM_LIMIT) * limit)
  }
}
