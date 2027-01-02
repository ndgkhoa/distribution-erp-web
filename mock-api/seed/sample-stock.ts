import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import type { StockCountLine } from '#mock-api/inventory/stock-count.ts'
import { StockCount } from '#mock-api/inventory/stock-count.ts'
import { loadCountLines, loadRecordedStock } from '#mock-api/inventory/stock-count-lines.ts'
import { StockCountRepository } from '#mock-api/inventory/stock-count-repository.ts'
import { StockLedger } from '#mock-api/inventory/stock-ledger.ts'
import type { SampleCalendar } from '#mock-api/seed/sample-calendar.ts'
import { SAMPLE_PRODUCTS } from '#mock-api/seed/sample-products.ts'

interface SampleCount {
  readonly warehouseId: string
  readonly counterId: string
  readonly openedAt: string
  readonly submittedAt: string
  readonly approvedAt?: string
  readonly categoryName: string | null
  readonly note: string
  readonly differences: Readonly<Record<string, number>>
  readonly reason: string
}

const APPROVER_ID = 'user-manager'
const OPENING_PERCENTAGES = {
  'wh-hcm': [350, 220, 410, 180, 260, 90, 300],
  'wh-hn': [160, 0, 210, 130, 80, 240],
} as const

const SAMPLE_COUNTS: readonly SampleCount[] = [
  {
    warehouseId: 'wh-hcm',
    counterId: 'user-hcm',
    openedAt: '2026-10-30T00:30:00Z',
    submittedAt: '2026-10-30T01:10:00Z',
    approvedAt: '2026-10-30T01:30:00Z',
    categoryName: null,
    note: 'Tồn đầu kỳ',
    differences: openingOf('wh-hcm'),
    reason: 'Tồn đầu kỳ',
  },
  {
    warehouseId: 'wh-hn',
    counterId: 'user-hn',
    openedAt: '2026-10-30T00:40:00Z',
    submittedAt: '2026-10-30T01:45:00Z',
    approvedAt: '2026-10-30T02:10:00Z',
    categoryName: null,
    note: 'Tồn đầu kỳ',
    differences: openingOf('wh-hn'),
    reason: 'Tồn đầu kỳ',
  },
  {
    warehouseId: 'wh-hcm',
    counterId: 'user-hcm',
    openedAt: '2026-12-15T06:00:00Z',
    submittedAt: '2026-12-15T08:45:00Z',
    approvedAt: '2026-12-15T09:20:00Z',
    categoryName: null,
    note: 'Kiểm kê giữa tháng',
    differences: { 'product-du-001': -14, 'product-tp-001': -6, 'product-gv-003': 2 },
    reason: 'Lệch khi đếm thực tế',
  },
  {
    warehouseId: 'wh-hn',
    counterId: 'user-hn',
    openedAt: '2026-12-30T02:00:00Z',
    submittedAt: '2026-12-30T03:15:00Z',
    categoryName: 'Đồ uống',
    note: 'Kiểm kê cuối năm',
    differences: { 'product-du-001': -4, 'product-du-005': 2 },
    reason: 'Lệch khi đếm thực tế',
  },
]

export async function postSampleStock(database: Database, calendar: SampleCalendar): Promise<void> {
  for (const sample of SAMPLE_COUNTS) await postSampleCount(database, calendar, sample)
}

async function postSampleCount(
  database: Database,
  calendar: SampleCalendar,
  sample: SampleCount,
): Promise<void> {
  const openedAt = calendar.toMoment(sample.openedAt)
  const submittedAt = calendar.toMoment(sample.submittedAt)
  const approvedAt = sample.approvedAt && calendar.toMoment(sample.approvedAt)
  const number = await new DocumentNumbers(database).next('SC', calendar.yearOf(sample.openedAt))
  const count = StockCount.open({
    id: number.toLowerCase(),
    number,
    warehouseId: sample.warehouseId,
    categoryName: sample.categoryName,
    note: sample.note,
    createdBy: sample.counterId,
    createdAt: openedAt,
    lines: await loadSampleLines(database, sample),
  })
  const { id, lines } = count.toProps()
  const changes = count.enter(
    lines.map(({ productId, recordedQty }) => ({
      productId,
      countedQty: recordedQty + (sample.differences[productId] ?? 0),
      reason: sample.reason,
    })),
    { counterId: sample.counterId, stock: await loadRecordedStock(database, sample.warehouseId) },
  )
  count.submit()

  await recordAt(openedAt, { actorId: sample.counterId, action: 'open' })
  await recordAt(submittedAt, { actorId: sample.counterId, action: 'enter', changes })
  await recordAt(submittedAt, { actorId: sample.counterId, action: 'submit' })
  if (approvedAt) {
    count.approve(APPROVER_ID)
    const ledger = new StockLedger(database, () => new Date(approvedAt))
    await ledger.post({ type: 'stock_count', id, number, actorId: APPROVER_ID }, count.movements())
    await recordAt(approvedAt, { actorId: APPROVER_ID, action: 'approve' })
  }
  await new StockCountRepository(database).save(count)

  async function recordAt(
    at: string,
    entry: Omit<Parameters<DocumentHistory['record']>[0], 'documentId'>,
  ): Promise<void> {
    await new DocumentHistory(database, () => new Date(at)).record({ documentId: id, ...entry })
  }
}

async function loadSampleLines(database: Database, sample: SampleCount): Promise<StockCountLine[]> {
  const categories = await database.categories.toArray()
  const category = categories.find(({ name }) => name === sample.categoryName)
  const products = SAMPLE_PRODUCTS.filter(({ categoryId }) => !category || categoryId === category.id)
  return loadCountLines(database, sample.warehouseId, products)
}

function openingOf(warehouseId: keyof typeof OPENING_PERCENTAGES): Record<string, number> {
  const percentages = OPENING_PERCENTAGES[warehouseId]
  return Object.fromEntries(
    SAMPLE_PRODUCTS.map(({ id, reorderPoint }, index) => [
      id,
      Math.round((reorderPoint * (percentages[index % percentages.length] ?? 0)) / 100),
    ]),
  )
}
