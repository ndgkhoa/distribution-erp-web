import { useI18n } from 'vue-i18n'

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
  const { d } = useI18n()

  function formatDate(date: string): string {
    return d(new Date(date), DATE)
  }

  function formatDateTime(moment: string): string {
    return d(new Date(moment), DATE_TIME)
  }

  return { formatDate, formatDateTime }
}
