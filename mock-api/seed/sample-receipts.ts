import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import { GoodsReceipt } from '#mock-api/purchasing/goods-receipt.ts'
import { GoodsReceiptPosting } from '#mock-api/purchasing/goods-receipt-posting.ts'
import { GoodsReceiptRepository } from '#mock-api/purchasing/goods-receipt-repository.ts'

interface SampleReceipt {
  readonly deliveryNote: string
  readonly createdAt: string
  readonly postedAt?: string
  readonly lines: readonly {
    readonly productId: string
    readonly acceptedQty: number
    readonly rejectedQty: number
  }[]
}

const YEAR = 2026
const RECEIVER_ID = 'user-hcm'
const ORDER = {
  orderId: 'po-2026-00001',
  supplierId: 'partner-2',
  warehouseId: 'wh-hcm',
  quarantineId: 'wh-hcm-quarantine',
}

const SAMPLE_RECEIPTS: readonly SampleReceipt[] = [
  {
    deliveryNote: 'BN-1230',
    createdAt: '2026-12-30T07:20:00Z',
    postedAt: '2026-12-30T07:45:00Z',
    lines: [{ productId: 'product-tp-002', acceptedQty: 96, rejectedQty: 4 }],
  },
  {
    deliveryNote: 'BN-1231',
    createdAt: '2026-12-31T01:30:00Z',
    lines: [{ productId: 'product-tp-003', acceptedQty: 60, rejectedQty: 0 }],
  },
]

export async function writeSampleReceipts(database: Database): Promise<void> {
  for (const sample of SAMPLE_RECEIPTS) await writeSampleReceipt(database, sample)
}

async function writeSampleReceipt(database: Database, sample: SampleReceipt): Promise<void> {
  const { createdAt, postedAt, deliveryNote, lines } = sample
  const number = await new DocumentNumbers(database).next('GR', YEAR)
  const id = number.toLowerCase()
  const receipt = GoodsReceipt.create(
    { ...ORDER, id, number, createdBy: RECEIVER_ID, createdAt },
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
