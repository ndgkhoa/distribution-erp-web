<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import StockTransferActions from '@/features/inventory/components/stock-transfer-actions.vue'
import StockTransferLines from '@/features/inventory/components/stock-transfer-lines.vue'
import StockTransferStatus from '@/features/inventory/components/stock-transfer-status.vue'
import { useStockTransfer } from '@/features/inventory/composables/use-stock-transfer'
import DocumentHistory from '@/shared/components/document-history.vue'
import PageHeader from '@/shared/components/page-header.vue'
import QueryState from '@/shared/components/query-state.vue'
import { useLocalDate } from '@/shared/composables/use-local-date'

const props = defineProps<{ transferId: string }>()

const { t } = useI18n()
const { formatDateTime } = useLocalDate()
const { data: transfer, isPending, error, refetch } = useStockTransfer(props.transferId)
const facts = computed(() => {
  if (!transfer.value) return []
  const { from_warehouse, to_warehouse, created_by, created_at, note } = transfer.value
  return [
    { label: t('transfers.from'), text: from_warehouse.name },
    { label: t('transfers.to'), text: to_warehouse.name },
    { label: t('transfers.createdBy'), text: created_by.name },
    { label: t('transfers.createdAt'), text: formatDateTime(created_at) },
    ...(note ? [{ label: t('transfers.note'), text: note }] : []),
  ]
})
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <template v-if="transfer">
      <PageHeader :title="transfer.number"><StockTransferActions :transfer="transfer" /></PageHeader>
      <section class="grid gap-4 rounded-lg border bg-card p-4 md:p-6">
        <StockTransferStatus class="justify-self-start" :status="transfer.status" />
        <dl class="grid grid-cols-2 gap-4 text-sm lg:grid-cols-4">
          <div v-for="fact in facts" :key="fact.label" class="grid content-start gap-1">
            <dt class="text-muted-foreground">{{ fact.label }}</dt>
            <dd class="font-medium wrap-anywhere">{{ fact.text }}</dd>
          </div>
        </dl>
      </section>
      <StockTransferLines :transfer="transfer" />
      <DocumentHistory :entries="transfer.history" />
    </template>
  </QueryState>
</template>
