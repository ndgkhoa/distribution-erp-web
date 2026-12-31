<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { COUNT_FIGURES, createStockCountColumns } from '@/features/inventory/columns/stock-count-columns'
import { useStockCountList } from '@/features/inventory/composables/use-stock-count-list'
import { useWarehouseOptions } from '@/features/inventory/composables/use-warehouse-options'
import { zListStockCountsQuery, zStockCountStatus } from '@/shared/api/generated/zod.gen'
import DataTable from '@/shared/components/data-table/data-table.vue'
import SearchField from '@/shared/components/search-field.vue'
import SelectFilter from '@/shared/components/select-filter.vue'
import { useListQuery } from '@/shared/composables/use-list-query'

const { t } = useI18n()
const { warehouseOptions } = useWarehouseOptions()
const { query, hasFilters, change, search, clearFilters } = useListQuery(zListStockCountsQuery)
const { countPage, isFetching, error, reload } = useStockCountList(query)
const columns = computed(() => createStockCountColumns(t))
const statuses = computed(() =>
  zStockCountStatus.options.map((status) => ({ value: status, label: t(`counts.statuses.${status}`) })),
)
</script>

<template>
  <DataTable
    name="stock-counts"
    :label="t('menu.items.counts')"
    :columns="columns"
    :numeric-columns="COUNT_FIGURES"
    :rows="countPage?.items"
    :total="countPage?.total ?? 0"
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
    <template #filters>
      <SearchField
        class="w-full sm:w-72"
        :text="query.q ?? ''"
        :label="t('counts.search')"
        @search="search"
      />
      <SelectFilter
        v-if="warehouseOptions.length > 1"
        :label="t('stock.warehouse')"
        :any-label="t('stock.anyWarehouse')"
        :options="warehouseOptions"
        :selected="query.warehouse_id"
        @select="change({ warehouse_id: $event })"
      />
      <SelectFilter
        :label="t('counts.status')"
        :any-label="t('counts.anyStatus')"
        :options="statuses"
        :selected="query.status"
        @select="change({ status: $event })"
      />
    </template>
  </DataTable>
</template>
