import { addDays, daysBetween } from '#kernel/local-date.ts'

const WRITTEN_FOR = '2026-12-31'
const DATE_LENGTH = 10
const YEAR_LENGTH = 4

export class SampleCalendar {
  private readonly shiftedDays: number

  constructor(today: string = WRITTEN_FOR) {
    this.shiftedDays = daysBetween(WRITTEN_FOR, today)
  }

  toDate(date: string): string {
    return addDays(date, this.shiftedDays)
  }

  toMoment(moment: string): string {
    return `${this.toDate(moment.slice(0, DATE_LENGTH))}${moment.slice(DATE_LENGTH)}`
  }

  daysAgo(days: number): string {
    return addDays(WRITTEN_FOR, -days)
  }

  yearOf(date: string): number {
    return Number(this.toDate(date.slice(0, DATE_LENGTH)).slice(0, YEAR_LENGTH))
  }
}
