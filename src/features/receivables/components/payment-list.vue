<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { createPaymentColumns, PAYMENT_FIGURES } from '@/features/receivables/columns/payment-columns'
import { usePaymentList } from '@/features/receivables/composables/use-payment-list'
import { zListPaymentsQuery, zPaymentMethod, zPaymentStatus } from '@/shared/api/generated/zod.gen'
import DataTable from '@/shared/components/data-table/data-table.vue'
import DateFilter from '@/shared/components/date-filter.vue'
import ExportButton from '@/shared/components/export-button.vue'
import ListTotal from '@/shared/components/list-total.vue'
import SearchField from '@/shared/components/search-field.vue'
import SelectFilter from '@/shared/components/select-filter.vue'
import { useListQuery } from '@/shared/composables/use-list-query'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { useMoney } from '@/shared/composables/use-money'

const { t } = useI18n()
const { formatDateTime } = useLocalDate()
const { formatMoney } = useMoney()
const { query, hasFilters, change, search, clearFilters } = useListQuery(zListPaymentsQuery)
const { paymentPage, isFetching, error, reload, exportFile } = usePaymentList(query)
const columns = computed(() => createPaymentColumns({ t, formatDateTime, formatMoney }))
const methods = computed(() =>
  zPaymentMethod.options.map((method) => ({ value: method, label: t(`payments.methods.${method}`) })),
)
const statuses = computed(() =>
  zPaymentStatus.options.map((status) => ({ value: status, label: t(`payments.statuses.${status}`) })),
)
</script>

<template>
  <DataTable
    name="payments"
    :label="t('menu.items.payments')"
    :columns="columns"
    :numeric-columns="PAYMENT_FIGURES"
    :rows="paymentPage?.items"
    :total="paymentPage?.total ?? 0"
    :page="query.page"
    :page-size="query.page_size"
    :is-fetching="isFetching"
    :has-filters="hasFilters"
    :error="error"
    @change-page="change({ page: $event })"
    @change-page-size="change({ page_size: $event })"
    @clear-filters="clearFilters"
    @retry="reload"
  >
    <template #tools>
      <ExportButton :name="t('menu.items.payments')" :load="exportFile" />
    </template>
    <template #filters>
      <SearchField
        class="w-full sm:w-84"
        :text="query.q ?? ''"
        :label="t('payments.search')"
        @search="search"
      />
      <SelectFilter
        :label="t('payments.method')"
        :any-label="t('payments.anyMethod')"
        :options="methods"
        :selected="query.method"
        @select="change({ method: $event })"
      />
      <SelectFilter
        :label="t('payments.status')"
        :any-label="t('payments.anyStatus')"
        :options="statuses"
        :selected="query.status"
        @select="change({ status: $event })"
      />
      <DateFilter :label="t('payments.from')" :date="query.from" @select="change({ from: $event })" />
      <DateFilter :label="t('payments.to')" :date="query.to" @select="change({ to: $event })" />
    </template>
    <template #totals>
      <ListTotal v-if="paymentPage" :label="t('payments.received')" :amount="paymentPage.amount" />
    </template>
  </DataTable>
</template>
