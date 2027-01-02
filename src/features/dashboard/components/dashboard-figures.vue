<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import FigureTile from '@/features/dashboard/components/figure-tile.vue'
import type { Dashboard } from '@/shared/api/generated/types.gen'
import { useMoney } from '@/shared/composables/use-money'

const props = defineProps<{
  dashboard: Dashboard
  range: { readonly from: string; readonly to: string }
}>()

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const deliveriesPath = computed(() => `/deliveries?from=${props.range.from}&to=${props.range.to}`)
const margin = computed(() => {
  const { revenue, gross_profit } = props.dashboard.period
  if (revenue === 0) return undefined
  return t('dashboard.margin', {
    percent: n(gross_profit / revenue, { style: 'percent', maximumFractionDigits: 1 }),
  })
})

function compare(figure: 'revenue' | 'gross_profit'): number | undefined {
  const before = props.dashboard.previous[figure]
  return before > 0 ? props.dashboard.period[figure] / before - 1 : undefined
}
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <FigureTile
      :label="t('dashboard.revenue')"
      :figure="formatMoney(dashboard.period.revenue)"
      :change="compare('revenue')"
      :detail="t('dashboard.beforeVat')"
      :to="deliveriesPath"
    />
    <FigureTile
      :label="t('dashboard.grossProfit')"
      :figure="formatMoney(dashboard.period.gross_profit)"
      :change="compare('gross_profit')"
      :detail="margin ?? ''"
      :to="deliveriesPath"
    />
    <FigureTile
      :label="t('dashboard.stockValue')"
      :figure="formatMoney(dashboard.stock_value)"
      :detail="t('dashboard.stockValueHint')"
      to="/stock"
    />
    <FigureTile
      :label="t('dashboard.overdueDebts')"
      :figure="formatMoney(dashboard.receivables.overdue)"
      :detail="t('dashboard.overdueDebtsHint', { amount: formatMoney(dashboard.receivables.owed) })"
      to="/receivables?age=overdue"
    />
  </div>
</template>
