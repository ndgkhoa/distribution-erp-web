<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { OrderCredit } from '@/shared/api/generated/types.gen'
import { useMoney } from '@/shared/composables/use-money'

const props = defineProps<{ credit: OrderCredit; total: number }>()

const { t } = useI18n()
const { formatMoney } = useMoney()
const figures = computed(() => {
  const { limit, owed, overdue, undelivered, prepaid, excess } = props.credit
  return [
    { label: t('sales.credit.owed'), text: formatMoney(owed) },
    { label: t('sales.credit.overdue'), text: formatMoney(overdue), isProblem: overdue > 0 },
    { label: t('sales.credit.undelivered'), text: formatMoney(undelivered) },
    { label: t('sales.credit.prepaid'), text: formatMoney(prepaid) },
    { label: t('sales.credit.thisOrder'), text: formatMoney(props.total) },
    {
      label: t('sales.credit.limit'),
      text: limit === null ? t('sales.credit.unlimited') : formatMoney(limit),
    },
    ...(excess > 0 ? [{ label: t('sales.credit.excess'), text: formatMoney(excess), isProblem: true }] : []),
  ]
})
</script>

<template>
  <section class="overflow-hidden rounded-lg border bg-card">
    <h2 class="border-b bg-muted/50 px-4 py-3 text-base font-semibold">{{ t('sales.credit.title') }}</h2>
    <dl class="grid grid-cols-2 gap-4 p-4 text-sm lg:grid-cols-4">
      <div v-for="figure in figures" :key="figure.label" class="grid content-start gap-1">
        <dt class="text-muted-foreground">{{ figure.label }}</dt>
        <dd class="font-medium tabular-nums" :class="figure.isProblem && 'text-destructive'">
          {{ figure.text }}
        </dd>
      </div>
    </dl>
  </section>
</template>
