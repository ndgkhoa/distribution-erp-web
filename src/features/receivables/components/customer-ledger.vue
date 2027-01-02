<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import LedgerTable from '@/features/receivables/components/ledger-table.vue'
import { useCustomerLedger } from '@/features/receivables/composables/use-customer-ledger'
import { zGetCustomerLedgerQuery } from '@/shared/api/generated/zod.gen'
import DateFilter from '@/shared/components/date-filter.vue'
import ExportButton from '@/shared/components/export-button.vue'
import PageHeader from '@/shared/components/page-header.vue'
import QueryState from '@/shared/components/query-state.vue'
import { useListQuery } from '@/shared/composables/use-list-query'

const props = defineProps<{ customerId: string }>()

const { t } = useI18n()
const { query, change } = useListQuery(zGetCustomerLedgerQuery)
const { ledger, isPending, isFetching, error, reload, exportFile } = useCustomerLedger(
  props.customerId,
  query,
)
</script>

<template>
  <PageHeader :title="ledger?.customer.name ?? t('receivables.ledger')">
    <ExportButton
      v-if="ledger"
      :name="`${t('receivables.ledger')} ${ledger.customer.name}`"
      :load="exportFile"
    />
  </PageHeader>
  <div class="flex flex-wrap items-center gap-2">
    <DateFilter :label="t('receivables.from')" :date="query.from" @select="change({ from: $event })" />
    <DateFilter :label="t('receivables.to')" :date="query.to" @select="change({ to: $event })" />
  </div>
  <QueryState :is-loading="isPending" :error="ledger ? undefined : error" @retry="reload">
    <LedgerTable
      v-if="ledger"
      class="transition-opacity"
      :class="isFetching && 'opacity-60'"
      :aria-busy="isFetching"
      :ledger="ledger"
    />
  </QueryState>
</template>
