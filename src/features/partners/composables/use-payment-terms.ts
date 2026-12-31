import { useI18n } from 'vue-i18n'

export function usePaymentTerms(): { formatPaymentTerms: (days: number) => string } {
  const { t } = useI18n()

  function formatPaymentTerms(days: number): string {
    return days === 0 ? t('partners.payAtOnce') : t('partners.termsDays', { days })
  }

  return { formatPaymentTerms }
}
