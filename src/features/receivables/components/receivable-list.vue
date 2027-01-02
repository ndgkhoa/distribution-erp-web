<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  createReceivableColumns,
  RECEIVABLE_FIGURES,
} from '@/features/receivables/columns/receivable-columns'
import { useReceivableList } from '@/features/receivables/composables/use-receivable-list'
import { zDebtAge, zListReceivablesQuery } from '@/shared/api/generated/zod.gen'
import DataTable from '@/shared/components/data-table/data-table.vue'
import ExportButton from '@/shared/components/export-button.vue'
import ListTotal from '@/shared/components/list-total.vue'
import SearchField from '@/shared/components/search-field.vue'
import SelectFilter from '@/shared/components/select-filter.vue'
import { useListQuery } from '@/shared/composables/use-list-query'
import { useMoney } from '@/shared/composables/use-money'

const { t } = useI18n()
const { formatMoney } = useMoney()
const { query, hasFilters, change, search, clearFilters } = useListQuery(zListReceivablesQuery)
const { receivablePage, isFetching, error, reload, exportFile } = useReceivableList(query)
const columns = computed(() => createReceivableColumns({ t, formatMoney }))
const ages = computed(() =>
  zDebtAge.options.map((age) => ({ value: age, label: t(`receivables.ages.${age}`) })),
)
</script>

<template>
  <DataTable
    name="receivables"
    :label="t('menu.items.receivables')"
    :columns="columns"
    :numeric-columns="RECEIVABLE_FIGURES"
    :rows="receivablePage?.items"
    :total="receivablePage?.total ?? 0"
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
      <ExportButton :name="t('menu.items.receivables')" :load="exportFile" />
    </template>
    <template #filters>
      <SearchField
        class="w-full sm:w-84"
        :text="query.q ?? ''"
        :label="t('receivables.search')"
        @search="search"
      />
      <SelectFilter
        :label="t('receivables.age')"
        :any-label="t('receivables.anyAge')"
        :options="ages"
        :selected="query.age"
        @select="change({ age: $event })"
      />
    </template>
    <template #totals>
      <template v-if="receivablePage">
        <ListTotal :label="t('receivables.owed')" :amount="receivablePage.totals.owed" />
        <ListTotal :label="t('receivables.ages.overdue')" :amount="receivablePage.totals.overdue" />
        <ListTotal :label="t('receivables.prepaid')" :amount="receivablePage.totals.prepaid" />
      </template>
    </template>
  </DataTable>
</template>
