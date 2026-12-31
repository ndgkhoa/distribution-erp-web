import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import { Delivery } from '#mock-api/sales/delivery.ts'
import { DeliveryPosting } from '#mock-api/sales/delivery-posting.ts'
import { DeliveryRepository } from '#mock-api/sales/delivery-repository.ts'

interface SampleDelivery {
  readonly recipient: string | null
  readonly createdAt: string
  readonly postedAt?: string
  readonly lines: readonly {
    readonly productId: string
    readonly quantity: number
  }[]
}

const YEAR = 2026
const SHIPPER_ID = 'user-hcm'
const ORDER = {
  orderId: 'so-2026-00001',
  customerId: 'partner-8',
  warehouseId: 'wh-hcm',
  salespersonId: 'user-sales',
}

const SAMPLE_DELIVERYS: readonly SampleDelivery[] = [
  {
    recipient: 'Lý Hoàng Phúc',
    createdAt: '2026-12-30T08:10:00Z',
    postedAt: '2026-12-30T08:30:00Z',
    lines: [{ productId: 'product-gd-001', quantity: 24 }],
  },
  {
    recipient: null,
    createdAt: '2026-12-31T02:05:00Z',
    lines: [{ productId: 'product-gd-003', quantity: 36 }],
  },
]

export async function writeSampleDeliveries(database: Database): Promise<void> {
  for (const sample of SAMPLE_DELIVERYS) await writeSampleDelivery(database, sample)
}

async function writeSampleDelivery(database: Database, sample: SampleDelivery): Promise<void> {
  const { createdAt, postedAt, recipient, lines } = sample
  const number = await new DocumentNumbers(database).next('DO', YEAR)
  const id = number.toLowerCase()
  const delivery = Delivery.create(
    { ...ORDER, id, number, createdBy: SHIPPER_ID, createdAt },
    { recipient, note: null, lines },
  )
  const entry = { documentId: id, actorId: SHIPPER_ID }
  await new DocumentHistory(database, () => new Date(createdAt)).record({ ...entry, action: 'create' })

  if (postedAt) {
    await new DeliveryPosting(database, () => new Date(postedAt)).post(delivery, SHIPPER_ID)
    await new DocumentHistory(database, () => new Date(postedAt)).record({ ...entry, action: 'post' })
  }
  await new DeliveryRepository(database).save(delivery)
}
