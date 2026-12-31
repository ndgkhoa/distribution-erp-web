import { toLocalDate } from '#kernel/local-date.ts'

const NUMBER = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })

interface DayParts {
  readonly day: string
  readonly month: string
  readonly year: string
}

export function formatPrintNumber(value: number): string {
  return NUMBER.format(value)
}

export function toDayParts(moment: string): DayParts {
  const [year = '', month = '', day = ''] = toLocalDate(new Date(moment)).split('-')
  return { day, month, year }
}
