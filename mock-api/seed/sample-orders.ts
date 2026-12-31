import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import type { DocumentAction } from '#mock-api/generated/types.gen.ts'
import { PurchaseOrder } from '#mock-api/purchasing/purchase-order.ts'
import { planOrder } from '#mock-api/purchasing/purchase-order-planner.ts'
import { PurchaseOrderRepository } from '#mock-api/purchasing/purchase-order-repository.ts'

interface SampleOrder {
  readonly supplierId: string
  readonly warehouseId: string
  readonly orderedOn: string
  readonly expectedOn: string
  readonly progress: 'draft' | 'submitted' | 'approved'
  readonly cartons: Readonly<Record<string, number>>
}

const YEAR = 2026
const BUYER_ID = 'user-buyer'
const MANAGER_ID = 'user-manager'
const CARTON_ID = 'unit-carton'
const DISCOUNT_PERCENT = 2

const SAMPLE_ORDERS: readonly SampleOrder[] = [
  {
    supplierId: 'partner-2',
    warehouseId: 'wh-hcm',
    orderedOn: '2026-12-28',
    expectedOn: '2027-01-06',
    progress: 'approved',
    cartons: { 'product-tp-002': 20, 'product-tp-003': 15 },
  },
  {
    supplierId: 'partner-1',
    warehouseId: 'wh-hn',
    orderedOn: '2026-12-30',
    expectedOn: '2027-01-08',
    progress: 'submitted',
    cartons: { 'product-du-002': 30, 'product-du-004': 25 },
  },
  {
    supplierId: 'partner-1',
    warehouseId: 'wh-hcm',
    orderedOn: '2026-12-31',
    expectedOn: '2027-01-12',
    progress: 'draft',
    cartons: { 'product-du-006': 40 },
  },
]

export async function writeSampleOrders(database: Database): Promise<void> {
  for (const sample of SAMPLE_ORDERS) await writeSampleOrder(database, sample)
}

async function writeSampleOrder(database: Database, sample: SampleOrder): Promise<void> {
  const { orderedOn, progress } = sample
  const number = await new DocumentNumbers(database).next('PO', YEAR)
  const id = number.toLowerCase()
  const products = new Map((await database.products.toArray()).map((product) => [product.id, product]))
  const lines = Object.entries(sample.cartons).map(([productId, quantity]) => {
    const { purchasePrice = 0, conversions = [] } = products.get(productId) ?? {}
    const factor = conversions.find(({ unitId }) => unitId === CARTON_ID)?.factor ?? 1
    return {
      product_id: productId,
      unit_id: CARTON_ID,
      quantity,
      unit_price: purchasePrice * factor,
      discount_percent: DISCOUNT_PERCENT,
    }
  })
  const plan = await planOrder(
    database,
    {
      supplier_id: sample.supplierId,
      warehouse_id: sample.warehouseId,
      expected_on: sample.expectedOn,
      note: null,
      lines,
    },
    orderedOn,
  )
  const createdAt = `${orderedOn}T02:15:00Z`
  const order = PurchaseOrder.create({ id, number, orderedOn, createdBy: BUYER_ID, createdAt }, plan)
  await record(createdAt, BUYER_ID, 'create')

  if (progress !== 'draft') {
    order.submit(0)
    await record(`${orderedOn}T02:40:00Z`, BUYER_ID, 'submit')
  }
  if (progress === 'approved') {
    order.approve(MANAGER_ID)
    await record(`${orderedOn}T07:10:00Z`, MANAGER_ID, 'approve')
  }
  await new PurchaseOrderRepository(database).save(order)

  async function record(at: string, actorId: string, action: DocumentAction): Promise<void> {
    await new DocumentHistory(database, () => new Date(at)).record({ documentId: id, actorId, action })
  }
}
