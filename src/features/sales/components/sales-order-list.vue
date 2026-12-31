<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { createSalesOrderColumns, SALE_FIGURES } from '@/features/sales/columns/sales-order-columns'
import { useSalesOrderList } from '@/features/sales/composables/use-sales-order-list'
import { zListSalesOrdersQuery, zSalesOrderStatus } from '@/shared/api/generated/zod.gen'
import DataTable from '@/shared/components/data-table/data-table.vue'
import ExportButton from '@/shared/components/export-button.vue'
import SearchField from '@/shared/components/search-field.vue'
import SelectFilter from '@/shared/components/select-filter.vue'
import { useListQuery } from '@/shared/composables/use-list-query'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { useMoney } from '@/shared/composables/use-money'
import { useWarehouseOptions } from '@/shared/composables/use-warehouse-options'

const { t } = useI18n()
const { formatDate } = useLocalDate()
const { formatMoney } = useMoney()
const { warehouseOptions } = useWarehouseOptions()
const { query, hasFilters, change, search, clearFilters } = useListQuery(zListSalesOrdersQuery)
const { orderPage, isFetching, error, reload, exportFile } = useSalesOrderList(query)
const columns = computed(() => createSalesOrderColumns({ t, formatDate, formatMoney }))
const statuses = computed(() =>
  zSalesOrderStatus.options.map((status) => ({ value: status, label: t(`sales.statuses.${status}`) })),
)
</script>

<template>
  <DataTable
    name="sales-orders"
    :label="t('menu.items.salesOrders')"
    :columns="columns"
    :numeric-columns="SALE_FIGURES"
    :rows="orderPage?.items"
    :total="orderPage?.total ?? 0"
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
      <ExportButton :name="t('menu.items.salesOrders')" :load="exportFile" />
    </template>
    <template #filters>
      <SearchField class="w-full sm:w-84" :text="query.q ?? ''" :label="t('sales.search')" @search="search" />
      <SelectFilter
        v-if="warehouseOptions.length > 1"
        :label="t('stock.warehouse')"
        :any-label="t('stock.anyWarehouse')"
        :options="warehouseOptions"
        :selected="query.warehouse_id"
        @select="change({ warehouse_id: $event })"
      />
      <SelectFilter
        :label="t('orders.status')"
        :any-label="t('orders.anyStatus')"
        :options="statuses"
        :selected="query.status"
        @select="change({ status: $event })"
      />
    </template>
  </DataTable>
</template>
