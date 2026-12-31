import { z } from 'zod'

import { addDays } from '#kernel/local-date.ts'

export const zPeriodName = z.enum(['today', 'week', 'days_30', 'month', 'last_month']).catch('days_30')

export type PeriodName = z.output<typeof zPeriodName>

export const PERIOD_NAMES = zPeriodName.unwrap().options

export function toDateRange(name: PeriodName, today: string): { from: string; to: string } {
  const monthStart = `${today.slice(0, -2)}01`
  const lastMonthEnd = addDays(monthStart, -1)
  const ranges = {
    today: { from: today, to: today },
    week: { from: addDays(today, -6), to: today },
    days_30: { from: addDays(today, -29), to: today },
    month: { from: monthStart, to: today },
    last_month: { from: `${lastMonthEnd.slice(0, -2)}01`, to: lastMonthEnd },
  }
  return ranges[name]
}
