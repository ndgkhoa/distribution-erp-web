import type { Locale } from '@/shared/i18n/i18n'
import { i18n } from '@/shared/i18n/i18n'

const DAY_FIRST_LOCALES: Readonly<Record<Locale, string>> = { vi: 'vi', en: 'en-GB' }
const DATE = { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' } as const
const DATE_TIME = {
  ...DATE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Ho_Chi_Minh',
} as const

interface LocalDate {
  readonly formatDate: (date: string) => string
  readonly formatDateTime: (moment: string) => string
}

export function useLocalDate(): LocalDate {
  function formatDate(date: string): string {
    return format(date, DATE)
  }

  function formatDateTime(moment: string): string {
    return format(moment, DATE_TIME)
  }

  function format(moment: string, options: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat(DAY_FIRST_LOCALES[i18n.global.locale.value], options).format(
      new Date(moment),
    )
  }

  return { formatDate, formatDateTime }
}
