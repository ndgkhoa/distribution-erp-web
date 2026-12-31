import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import { planOrderLines } from '#mock-api/documents/order-line-planner.ts'
import type { DocumentAction } from '#mock-api/generated/types.gen.ts'
import { loadAvailable } from '#mock-api/inventory/available-stock.ts'
import { SalesOrder } from '#mock-api/sales/sales-order.ts'
import { SalesOrderRepository } from '#mock-api/sales/sales-order-repository.ts'

interface SampleSale {
  readonly customerId: string
  readonly warehouseId: string
  readonly createdBy: string
  readonly orderedOn: string
  readonly expectedOn: string
  readonly isConfirmed: boolean
  readonly cartons: Readonly<Record<string, number>>
}

const YEAR = 2026
const CARTON_ID = 'unit-carton'
const DISCOUNT_PERCENT = 3

const SAMPLE_SALES: readonly SampleSale[] = [
  {
    customerId: 'partner-8',
    warehouseId: 'wh-hcm',
    createdBy: 'user-sales',
    orderedOn: '2026-12-29',
    expectedOn: '2027-01-05',
    isConfirmed: true,
    cartons: { 'product-gd-001': 5, 'product-gd-003': 3 },
  },
  {
    customerId: 'partner-9',
    warehouseId: 'wh-hn',
    createdBy: 'user-manager',
    orderedOn: '2026-12-30',
    expectedOn: '2027-01-06',
    isConfirmed: true,
    cartons: { 'product-su-003': 4 },
  },
  {
    customerId: 'partner-18',
    warehouseId: 'wh-hcm',
    createdBy: 'user-sales',
    orderedOn: '2026-12-31',
    expectedOn: '2027-01-07',
    isConfirmed: false,
    cartons: { 'product-cs-001': 1, 'product-cs-002': 2 },
  },
]

export async function writeSampleSales(database: Database): Promise<void> {
  for (const sample of SAMPLE_SALES) await writeSampleSale(database, sample)
}

async function writeSampleSale(database: Database, sample: SampleSale): Promise<void> {
  const { customerId, warehouseId, createdBy, orderedOn, expectedOn, isConfirmed, cartons } = sample
  const number = await new DocumentNumbers(database).next('SO', YEAR)
  const id = number.toLowerCase()
  const createdAt = `${orderedOn}T03:20:00Z`
  const lines = await planOrderLines(
    database,
    Object.entries(cartons).map(([product_id, quantity]) => ({
      product_id,
      unit_id: CARTON_ID,
      quantity,
      discount_percent: DISCOUNT_PERCENT,
    })),
    { orderedOn, priceOf: (_, { salePrice }, factor) => salePrice * factor },
  )
  const { billingAddress = '', deliveryAddresses = [] } = (await database.partners.get(customerId)) ?? {}
  const order = SalesOrder.create(
    { id, number, orderedOn, createdBy, createdAt },
    {
      customerId,
      warehouseId,
      deliveryAddress: deliveryAddresses[0]?.address ?? billingAddress,
      expectedOn,
      note: null,
      lines,
    },
  )
  await record(createdAt, 'create')
  if (isConfirmed) {
    order.confirm(await loadAvailable(database))
    await record(`${orderedOn}T03:35:00Z`, 'confirm')
  }
  await new SalesOrderRepository(database).save(order)

  async function record(at: string, action: DocumentAction): Promise<void> {
    await new DocumentHistory(database, () => new Date(at)).record({
      documentId: id,
      actorId: createdBy,
      action,
    })
  }
}
