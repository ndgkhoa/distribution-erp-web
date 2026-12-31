<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { OrderTotals } from '@/shared/api/generated/types.gen'
import { useMoney } from '@/shared/composables/use-money'

defineProps<{ totals: OrderTotals }>()

const { t } = useI18n()
const { formatMoney } = useMoney()
</script>

<template>
  <dl class="ml-auto grid w-full max-w-sm grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-sm tabular-nums">
    <dt class="text-muted-foreground">{{ t('orders.net') }}</dt>
    <dd class="text-right">{{ formatMoney(totals.net) }}</dd>
    <template v-for="rate in totals.vat_by_rate" :key="rate.percent">
      <dt class="text-muted-foreground">{{ t('orders.vatAt', { percent: rate.percent }) }}</dt>
      <dd class="text-right">{{ formatMoney(rate.vat) }}</dd>
    </template>
    <dt class="text-base font-semibold">{{ t('orders.total') }}</dt>
    <dd class="text-right text-base font-semibold">{{ formatMoney(totals.total) }}</dd>
  </dl>
</template>
