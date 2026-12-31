import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import type { DocumentAction } from '#mock-api/generated/types.gen.ts'
import { StockLedger } from '#mock-api/inventory/stock-ledger.ts'
import { StockTransfer } from '#mock-api/inventory/stock-transfer.ts'
import { StockTransferRepository } from '#mock-api/inventory/stock-transfer-repository.ts'
import type { SampleCalendar } from '#mock-api/seed/sample-calendar.ts'

interface SampleTransfer {
  readonly note: string
  readonly createdAt: string
  readonly dispatchedAt: string
  readonly receivedAt?: string
  readonly quantities: Readonly<Record<string, number>>
}

const SENDER_ID = 'user-hcm'
const RECEIVER_ID = 'user-hn'

const SAMPLE_TRANSFERS: readonly SampleTransfer[] = [
  {
    note: 'Bổ sung hàng cho kho Long Biên',
    createdAt: '2026-12-18T01:20:00Z',
    dispatchedAt: '2026-12-18T03:05:00Z',
    receivedAt: '2026-12-21T02:40:00Z',
    quantities: { 'product-gv-001': 24, 'product-gd-004': 12 },
  },
  {
    note: 'Bổ sung hàng Tết',
    createdAt: '2026-12-29T02:00:00Z',
    dispatchedAt: '2026-12-29T04:30:00Z',
    quantities: { 'product-gv-001': 12, 'product-tp-002': 20 },
  },
]

export async function postSampleTransfers(database: Database, calendar: SampleCalendar): Promise<void> {
  for (const sample of SAMPLE_TRANSFERS) await postSampleTransfer(database, calendar, sample)
}

async function postSampleTransfer(
  database: Database,
  calendar: SampleCalendar,
  sample: SampleTransfer,
): Promise<void> {
  const number = await new DocumentNumbers(database).next('TF', calendar.yearOf(sample.createdAt))
  const id = number.toLowerCase()
  const { note, quantities } = sample
  const createdAt = calendar.toMoment(sample.createdAt)
  const dispatchedAt = calendar.toMoment(sample.dispatchedAt)
  const receivedAt = sample.receivedAt && calendar.toMoment(sample.receivedAt)
  const transfer = StockTransfer.create(
    { id, number, transitId: 'wh-transit', createdBy: SENDER_ID, createdAt },
    {
      fromWarehouseId: 'wh-hcm',
      toWarehouseId: 'wh-hn',
      note,
      lines: Object.entries(quantities).map(([productId, quantity]) => ({ productId, quantity })),
    },
  )

  await record(createdAt, SENDER_ID, 'create')
  transfer.carryValues(await ledgerAt(dispatchedAt).post(referenceBy(SENDER_ID), transfer.dispatch()))
  await record(dispatchedAt, SENDER_ID, 'dispatch')
  if (receivedAt) {
    await ledgerAt(receivedAt).post(referenceBy(RECEIVER_ID), transfer.receive())
    await record(receivedAt, RECEIVER_ID, 'receive')
  }
  await new StockTransferRepository(database).save(transfer)

  function ledgerAt(at: string): StockLedger {
    return new StockLedger(database, () => new Date(at))
  }

  function referenceBy(actorId: string): Parameters<StockLedger['post']>[0] {
    return { type: 'stock_transfer', id, number, actorId }
  }

  async function record(at: string, actorId: string, action: DocumentAction): Promise<void> {
    await new DocumentHistory(database, () => new Date(at)).record({ documentId: id, actorId, action })
  }
}
