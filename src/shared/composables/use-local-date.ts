import { useI18n } from 'vue-i18n'

const FORMAT = { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' } as const

export function useLocalDate(): { formatDate: (date: string) => string } {
  const { d } = useI18n()

  function formatDate(date: string): string {
    return d(new Date(date), FORMAT)
  }

  return { formatDate }
}
