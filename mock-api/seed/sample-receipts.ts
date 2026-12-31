import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import { GoodsReceipt } from '#mock-api/purchasing/goods-receipt.ts'
import { GoodsReceiptPosting } from '#mock-api/purchasing/goods-receipt-posting.ts'
import { GoodsReceiptRepository } from '#mock-api/purchasing/goods-receipt-repository.ts'
import type { SampleCalendar } from '#mock-api/seed/sample-calendar.ts'

interface ReceivedOrder {
  readonly supplierId: string
  readonly warehouseId: string
  readonly quarantineId: string
}

export interface SampleReceipt {
  readonly deliveryNote: string | null
  readonly order: ReceivedOrder
  readonly createdAt: string
  readonly postedAt?: string
  readonly lines: readonly {
    readonly productId: string
    readonly acceptedQty: number
    readonly rejectedQty: number
  }[]
}

const RECEIVER_ID = 'user-hcm'
const ORDER = { supplierId: 'partner-2', warehouseId: 'wh-hcm', quarantineId: 'wh-hcm-quarantine' }

const SAMPLE_RECEIPTS: readonly SampleReceipt[] = [
  {
    order: ORDER,
    deliveryNote: 'BN-1230',
    createdAt: '2026-12-30T07:20:00Z',
    postedAt: '2026-12-30T07:45:00Z',
    lines: [{ productId: 'product-tp-002', acceptedQty: 96, rejectedQty: 4 }],
  },
  {
    order: ORDER,
    deliveryNote: 'BN-1231',
    createdAt: '2026-12-31T01:30:00Z',
    lines: [{ productId: 'product-tp-003', acceptedQty: 60, rejectedQty: 0 }],
  },
]

export async function writeSampleReceipts(
  database: Database,
  calendar: SampleCalendar,
  orderId: string,
): Promise<void> {
  for (const sample of SAMPLE_RECEIPTS) await writeSampleReceipt(database, calendar, { ...sample, orderId })
}

export async function writeSampleReceipt(
  database: Database,
  calendar: SampleCalendar,
  sample: SampleReceipt & { readonly orderId: string },
): Promise<void> {
  const { order, orderId, deliveryNote, lines } = sample
  const createdAt = calendar.toMoment(sample.createdAt)
  const postedAt = sample.postedAt && calendar.toMoment(sample.postedAt)
  const number = await new DocumentNumbers(database).next('GR', calendar.yearOf(sample.createdAt))
  const id = number.toLowerCase()
  const receipt = GoodsReceipt.create(
    { ...order, orderId, id, number, createdBy: RECEIVER_ID, createdAt },
    { deliveryNote, note: null, lines },
  )
  const entry = { documentId: id, actorId: RECEIVER_ID }
  await new DocumentHistory(database, () => new Date(createdAt)).record({ ...entry, action: 'create' })

  if (postedAt) {
    await new GoodsReceiptPosting(database, () => new Date(postedAt)).post(receipt, RECEIVER_ID)
    await new DocumentHistory(database, () => new Date(postedAt)).record({ ...entry, action: 'post' })
  }
  await new GoodsReceiptRepository(database).save(receipt)
}
