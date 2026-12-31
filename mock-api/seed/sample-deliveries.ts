import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import { Delivery } from '#mock-api/sales/delivery.ts'
import { DeliveryPosting } from '#mock-api/sales/delivery-posting.ts'
import { DeliveryRepository } from '#mock-api/sales/delivery-repository.ts'
import type { SampleCalendar } from '#mock-api/seed/sample-calendar.ts'

interface DeliveredOrder {
  readonly customerId: string
  readonly warehouseId: string
  readonly salespersonId: string
}

export interface SampleDelivery {
  readonly recipient: string | null
  readonly order: DeliveredOrder
  readonly createdAt: string
  readonly postedAt?: string
  readonly lines: readonly {
    readonly productId: string
    readonly quantity: number
  }[]
}

const SHIPPER_ID = 'user-hcm'
const ORDER = { customerId: 'partner-8', warehouseId: 'wh-hcm', salespersonId: 'user-sales' }

const SAMPLE_DELIVERIES: readonly SampleDelivery[] = [
  {
    order: ORDER,
    recipient: 'Lý Hoàng Phúc',
    createdAt: '2026-12-30T08:10:00Z',
    postedAt: '2026-12-30T08:30:00Z',
    lines: [{ productId: 'product-gd-001', quantity: 24 }],
  },
  {
    order: ORDER,
    recipient: null,
    createdAt: '2026-12-31T02:05:00Z',
    lines: [{ productId: 'product-gd-003', quantity: 36 }],
  },
]

export async function writeSampleDeliveries(
  database: Database,
  calendar: SampleCalendar,
  orderId: string,
): Promise<void> {
  for (const sample of SAMPLE_DELIVERIES) {
    await writeSampleDelivery(database, calendar, { ...sample, orderId })
  }
}

export async function writeSampleDelivery(
  database: Database,
  calendar: SampleCalendar,
  sample: SampleDelivery & { readonly orderId: string },
): Promise<void> {
  const { order, orderId, recipient, lines } = sample
  const createdAt = calendar.toMoment(sample.createdAt)
  const postedAt = sample.postedAt && calendar.toMoment(sample.postedAt)
  const number = await new DocumentNumbers(database).next('DO', calendar.yearOf(sample.createdAt))
  const id = number.toLowerCase()
  const delivery = Delivery.create(
    { ...order, orderId, id, number, createdBy: SHIPPER_ID, createdAt },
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
