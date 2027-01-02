import { daysBetween } from '#kernel/local-date.ts'
import type { DebtAge, ReceivableFigures } from '#mock-api/generated/types.gen.ts'
import type { CustomerDebt, DeliveryDebt } from '#mock-api/receivables/customer-debt.ts'

type AgeBucket = Exclude<DebtAge, 'overdue'> | 'not_due'

const BUCKETS: readonly { readonly name: AgeBucket; readonly lastDay: number }[] = [
  { name: 'not_due', lastDay: 0 },
  { name: 'days_1_30', lastDay: 30 },
  { name: 'days_31_60', lastDay: 60 },
  { name: 'days_61_90', lastDay: 90 },
]

const NOTHING: ReceivableFigures = {
  owed: 0,
  overdue: 0,
  not_due: 0,
  days_1_30: 0,
  days_31_60: 0,
  days_61_90: 0,
  over_90: 0,
  prepaid: 0,
}

export function ageDebts({ openDebts, prepaid }: CustomerDebt, today: string): ReceivableFigures {
  return addReceivables([{ ...NOTHING, prepaid }, ...openDebts.map((debt) => ageDebt(debt, today))])
}

export function addReceivables(figures: readonly ReceivableFigures[]): ReceivableFigures {
  return figures.reduce(
    (sum, next) => ({
      owed: sum.owed + next.owed,
      overdue: sum.overdue + next.overdue,
      not_due: sum.not_due + next.not_due,
      days_1_30: sum.days_1_30 + next.days_1_30,
      days_31_60: sum.days_31_60 + next.days_31_60,
      days_61_90: sum.days_61_90 + next.days_61_90,
      over_90: sum.over_90 + next.over_90,
      prepaid: sum.prepaid + next.prepaid,
    }),
    NOTHING,
  )
}

function ageDebt({ dueOn, open }: DeliveryDebt, today: string): ReceivableFigures {
  const daysLate = daysBetween(dueOn, today)
  const bucket = BUCKETS.find(({ lastDay }) => daysLate <= lastDay)?.name ?? 'over_90'
  return { ...NOTHING, owed: open, overdue: daysLate > 0 ? open : 0, [bucket]: open }
}
