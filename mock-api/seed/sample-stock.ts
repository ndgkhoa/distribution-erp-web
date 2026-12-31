import type { Database } from '#mock-api/database.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import type { StockChange } from '#mock-api/inventory/stock-ledger.ts'
import { StockLedger } from '#mock-api/inventory/stock-ledger.ts'
import { SAMPLE_PRODUCTS } from '#mock-api/seed/sample-products.ts'

interface SampleCount {
  readonly at: string
  readonly actorId: string
  readonly changes: readonly StockChange[]
}

const YEAR = 2026
const OPENING_PERCENTAGES = {
  'wh-hcm': [350, 220, 410, 180, 260, 90, 300],
  'wh-hn': [160, 0, 210, 130, 80, 240],
} as const

const SAMPLE_COUNTS: readonly SampleCount[] = [
  { at: '2026-12-01T01:30:00Z', actorId: 'user-hcm', changes: openingOf('wh-hcm') },
  { at: '2026-12-01T02:10:00Z', actorId: 'user-hn', changes: openingOf('wh-hn') },
  {
    at: '2026-12-15T09:20:00Z',
    actorId: 'user-hcm',
    changes: [
      { direction: 'out', warehouseId: 'wh-hcm', productId: 'product-du-001', quantity: 14 },
      { direction: 'out', warehouseId: 'wh-hcm', productId: 'product-tp-001', quantity: 6 },
      { direction: 'in', warehouseId: 'wh-hcm', productId: 'product-gv-003', quantity: 2, value: 79_600 },
    ],
  },
]

export async function postSampleStock(database: Database): Promise<void> {
  const numbers = new DocumentNumbers(database)
  for (const { at, actorId, changes } of SAMPLE_COUNTS) {
    const number = await numbers.next('SC', YEAR)
    const ledger = new StockLedger(database, () => new Date(at))
    await ledger.post({ type: 'stock_count', id: number.toLowerCase(), number, actorId }, changes)
  }
}

function openingOf(warehouseId: keyof typeof OPENING_PERCENTAGES): StockChange[] {
  const percentages = OPENING_PERCENTAGES[warehouseId]
  return SAMPLE_PRODUCTS.flatMap(({ id, reorderPoint, purchasePrice }, index) => {
    const quantity = Math.round((reorderPoint * (percentages[index % percentages.length] ?? 0)) / 100)
    if (quantity === 0) return []
    return [
      { direction: 'in' as const, warehouseId, productId: id, quantity, value: quantity * purchasePrice },
    ]
  })
}
