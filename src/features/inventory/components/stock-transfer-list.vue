<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  createStockTransferColumns,
  TRANSFER_FIGURES,
} from '@/features/inventory/columns/stock-transfer-columns'
import { useStockTransferList } from '@/features/inventory/composables/use-stock-transfer-list'
import { useWarehouseOptions } from '@/features/inventory/composables/use-warehouse-options'
import { zListStockTransfersQuery, zStockTransferStatus } from '@/shared/api/generated/zod.gen'
import DataTable from '@/shared/components/data-table/data-table.vue'
import SearchField from '@/shared/components/search-field.vue'
import SelectFilter from '@/shared/components/select-filter.vue'
import { useListQuery } from '@/shared/composables/use-list-query'

const { t } = useI18n()
const { warehouseOptions } = useWarehouseOptions()
const { query, hasFilters, change, search, clearFilters } = useListQuery(zListStockTransfersQuery)
const { transferPage, isFetching, error, reload } = useStockTransferList(query)
const columns = computed(() => createStockTransferColumns(t))
const statuses = computed(() =>
  zStockTransferStatus.options.map((status) => ({ value: status, label: t(`transfers.statuses.${status}`) })),
)
</script>

<template>
  <DataTable
    name="stock-transfers"
    :label="t('menu.items.transfers')"
    :columns="columns"
    :numeric-columns="TRANSFER_FIGURES"
    :rows="transferPage?.items"
    :total="transferPage?.total ?? 0"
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
        :label="t('transfers.search')"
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
        :label="t('transfers.status')"
        :any-label="t('transfers.anyStatus')"
        :options="statuses"
        :selected="query.status"
        @select="change({ status: $event })"
      />
    </template>
  </DataTable>
</template>
