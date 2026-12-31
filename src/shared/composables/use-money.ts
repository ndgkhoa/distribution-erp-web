import { useI18n } from 'vue-i18n'

export function useMoney(): { formatMoney: (amount: number) => string } {
  const { t, n } = useI18n()

  function formatMoney(amount: number): string {
    return t('money', { amount: n(amount, { maximumFractionDigits: 2 }) })
  }

  return { formatMoney }
}
