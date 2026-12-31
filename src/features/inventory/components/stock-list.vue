<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { createStockColumns, STOCK_FIGURES } from '@/features/inventory/columns/stock-columns'
import { useStockList } from '@/features/inventory/composables/use-stock-list'
import { zListStockQuery, zStockLevel } from '@/shared/api/generated/zod.gen'
import DataTable from '@/shared/components/data-table/data-table.vue'
import ExportButton from '@/shared/components/export-button.vue'
import ListTotal from '@/shared/components/list-total.vue'
import SearchField from '@/shared/components/search-field.vue'
import SelectFilter from '@/shared/components/select-filter.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { useListQuery } from '@/shared/composables/use-list-query'
import { useMoney } from '@/shared/composables/use-money'
import { useWarehouseOptions } from '@/shared/composables/use-warehouse-options'

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const { can } = useCurrentUser()
const { warehouseOptions } = useWarehouseOptions()
const { query, hasFilters, change, search, clearFilters } = useListQuery(zListStockQuery)
const { stockPage, isFetching, error, reload, exportFile } = useStockList(query)
const columns = computed(() =>
  createStockColumns({
    t,
    formatNumber: (quantity) => n(quantity),
    formatMoney,
    canSeeCost: can('product.cost'),
  }),
)
const levels = computed(() =>
  zStockLevel.options.map((level) => ({ value: level, label: t(`stock.levels.${level}`) })),
)
</script>

<template>
  <DataTable
    name="stock"
    :label="t('menu.items.stock')"
    :columns="columns"
    :numeric-columns="STOCK_FIGURES"
    :rows="stockPage?.items"
    :total="stockPage?.total ?? 0"
    :page="query.page"
    :page-size="query.page_size"
    :sort="query.sort"
    :is-fetching="isFetching"
    :has-filters="hasFilters"
    :error="error"
    @sort="change({ sort: $event })"
    @change-page="change({ page: $event })"
    @change-page-size="change({ page_size: $event })"
    @clear-filters="clearFilters"
    @retry="reload"
  >
    <template #tools>
      <ExportButton :name="t('menu.items.stock')" :load="exportFile" />
    </template>
    <template #filters>
      <SearchField class="w-full sm:w-72" :text="query.q ?? ''" :label="t('stock.search')" @search="search" />
      <SelectFilter
        v-if="warehouseOptions.length > 1"
        :label="t('stock.warehouse')"
        :any-label="t('stock.anyWarehouse')"
        :options="warehouseOptions"
        :selected="query.warehouse_id"
        @select="change({ warehouse_id: $event })"
      />
      <SelectFilter
        :label="t('stock.level')"
        :any-label="t('stock.anyLevel')"
        :options="levels"
        :selected="query.level"
        @select="change({ level: $event })"
      />
    </template>
    <template #totals>
      <ListTotal
        v-if="stockPage?.value !== undefined"
        :label="t('stock.totalValue')"
        :amount="stockPage.value"
      />
    </template>
  </DataTable>
</template>
