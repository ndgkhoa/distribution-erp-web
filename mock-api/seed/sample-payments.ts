import { addDays, toLocalDate } from '#kernel/local-date.ts'
import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import type { PaymentMethod } from '#mock-api/generated/types.gen.ts'
import type { Allocation } from '#mock-api/receivables/payment.ts'
import { Payment } from '#mock-api/receivables/payment.ts'
import { PaymentRepository } from '#mock-api/receivables/payment-repository.ts'
import type { SampleCalendar } from '#mock-api/seed/sample-calendar.ts'

interface SamplePayment {
  readonly customerId: string
  readonly method: PaymentMethod
  readonly amount: number
  readonly payer: string | null
  readonly bankReference: string | null
  readonly paidOn: string
  readonly allocations: readonly Allocation[]
}

interface PaidTrade {
  readonly calendar: SampleCalendar
  readonly hasPastTrade: boolean
}

const ACCOUNTANT_ID = 'user-accountant'
const LATEST_PAYMENT = '2026-12-31'
const LATE_CUSTOMERS = ['partner-11', 'partner-20']
const YEAR_LENGTH = 4

const SAMPLE_PAYMENT: SamplePayment = {
  customerId: 'partner-8',
  method: 'cash',
  amount: 300_000,
  payer: 'Lý Hoàng Phúc',
  bankReference: null,
  paidOn: LATEST_PAYMENT,
  allocations: [{ deliveryId: 'do-2026-00001', amount: 300_000 }],
}

export async function writeSamplePayments(
  database: Database,
  { calendar, hasPastTrade }: PaidTrade,
): Promise<void> {
  const today = calendar.toDate(LATEST_PAYMENT)
  const payments = hasPastTrade
    ? await planPastPayments(database, today)
    : [{ ...SAMPLE_PAYMENT, paidOn: today }]
  for (const payment of payments) await writeSamplePayment(database, payment)
}

async function planPastPayments(database: Database, today: string): Promise<SamplePayment[]> {
  const deliveries = await database.deliveries.toArray()
  return deliveries
    .flatMap(({ id, number, customerId, debt, postedAt }): SamplePayment[] => {
      if (!debt || !postedAt || debt.dueOn >= today || LATE_CUSTOMERS.includes(customerId)) return []
      const isCash = toLocalDate(new Date(postedAt)) === debt.dueOn
      return [
        {
          customerId,
          method: isCash ? 'cash' : 'transfer',
          amount: debt.amount,
          payer: null,
          bankReference: isCash ? null : `CK ${number}`,
          paidOn: isCash ? debt.dueOn : addDays(debt.dueOn, -1),
          allocations: [{ deliveryId: id, amount: debt.amount }],
        },
      ]
    })
    .toSorted((first, second) => first.paidOn.localeCompare(second.paidOn))
}

async function writeSamplePayment(database: Database, sample: SamplePayment): Promise<void> {
  const { paidOn, allocations, ...content } = sample
  const createdAt = `${paidOn}T09:30:00Z`
  const number = await new DocumentNumbers(database).next('PM', Number(paidOn.slice(0, YEAR_LENGTH)))
  const id = number.toLowerCase()
  const payment = Payment.record(
    { id, number, createdBy: ACCOUNTANT_ID, createdAt },
    { ...content, note: null },
    { allocations, openAmounts: new Map(allocations.map(({ deliveryId, amount }) => [deliveryId, amount])) },
  )
  await new PaymentRepository(database).save(payment)
  await new DocumentHistory(database, () => new Date(createdAt)).record({
    documentId: id,
    actorId: ACCOUNTANT_ID,
    action: 'create',
  })
}
