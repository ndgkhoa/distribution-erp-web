<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import StockCountActions from '@/features/inventory/components/stock-count-actions.vue'
import StockCountEntry from '@/features/inventory/components/stock-count-entry.vue'
import StockCountLines from '@/features/inventory/components/stock-count-lines.vue'
import StockCountStatus from '@/features/inventory/components/stock-count-status.vue'
import { useStockCount } from '@/features/inventory/composables/use-stock-count'
import DocumentHistory from '@/shared/components/document-history.vue'
import PageHeader from '@/shared/components/page-header.vue'
import QueryState from '@/shared/components/query-state.vue'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { useMoney } from '@/shared/composables/use-money'

const props = defineProps<{ countId: string }>()

const { t } = useI18n()
const { formatMoney } = useMoney()
const { formatDateTime } = useLocalDate()
const { data: count, isPending, error, refetch } = useStockCount(props.countId)
const canEnter = computed(
  () => count.value?.allowed_actions.some(({ action, allowed }) => action === 'enter' && allowed) ?? false,
)
const isOwnCount = computed(
  () => count.value?.allowed_actions.some(({ reason }) => reason === 'self_approval_forbidden') ?? false,
)
const facts = computed(() => {
  if (!count.value) return []
  const { warehouse, category_name, created_by, created_at, note, estimated_value } = count.value
  const { counted_line_count, line_count, difference_count } = count.value
  return [
    { label: t('stock.warehouse'), text: warehouse.name },
    { label: t('counts.scope'), text: category_name ?? t('counts.everyProduct') },
    { label: t('counts.openedBy'), text: created_by.name },
    { label: t('counts.openedAt'), text: formatDateTime(created_at) },
    { label: t('counts.countedLines'), text: `${counted_line_count}/${line_count}` },
    { label: t('counts.differentLines'), text: String(difference_count) },
    ...(estimated_value === undefined
      ? []
      : [{ label: t('counts.estimatedValue'), text: formatMoney(estimated_value) }]),
    ...(note ? [{ label: t('counts.note'), text: note }] : []),
  ]
})
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <template v-if="count">
      <PageHeader :title="count.number"><StockCountActions :count="count" /></PageHeader>
      <section class="grid gap-4 rounded-lg border bg-card p-4 md:p-6">
        <div class="flex flex-wrap items-center gap-3">
          <StockCountStatus :status="count.status" />
          <p v-if="isOwnCount" class="text-sm text-muted-foreground">
            {{ t('problems.self_approval_forbidden') }}
          </p>
        </div>
        <dl class="grid grid-cols-2 gap-4 text-sm lg:grid-cols-4">
          <div v-for="fact in facts" :key="fact.label" class="grid content-start gap-1">
            <dt class="text-muted-foreground">{{ fact.label }}</dt>
            <dd class="font-medium wrap-anywhere">{{ fact.text }}</dd>
          </div>
        </dl>
      </section>
      <StockCountEntry v-if="canEnter" :count="count" />
      <StockCountLines v-else :count="count" />
      <DocumentHistory :entries="count.history" />
    </template>
  </QueryState>
</template>
