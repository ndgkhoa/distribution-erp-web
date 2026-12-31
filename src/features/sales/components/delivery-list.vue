<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { createDeliveryColumns, DELIVERY_FIGURES } from '@/features/sales/columns/delivery-columns'
import { useDeliveryList } from '@/features/sales/composables/use-delivery-list'
import { zDeliveryStatus, zListDeliveriesQuery } from '@/shared/api/generated/zod.gen'
import DataTable from '@/shared/components/data-table/data-table.vue'
import DateFilter from '@/shared/components/date-filter.vue'
import ExportButton from '@/shared/components/export-button.vue'
import ListTotal from '@/shared/components/list-total.vue'
import SearchField from '@/shared/components/search-field.vue'
import SelectFilter from '@/shared/components/select-filter.vue'
import { useListQuery } from '@/shared/composables/use-list-query'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { useMoney } from '@/shared/composables/use-money'
import { useWarehouseOptions } from '@/shared/composables/use-warehouse-options'

const { t } = useI18n()
const { formatDateTime } = useLocalDate()
const { formatMoney } = useMoney()
const { warehouseOptions } = useWarehouseOptions()
const { query, hasFilters, change, search, clearFilters } = useListQuery(zListDeliveriesQuery)
const { deliveryPage, isFetching, error, reload, exportFile } = useDeliveryList(query)
const columns = computed(() => createDeliveryColumns({ t, formatDateTime, formatMoney }))
const statuses = computed(() =>
  zDeliveryStatus.options.map((status) => ({ value: status, label: t(`deliveries.statuses.${status}`) })),
)
</script>

<template>
  <DataTable
    name="deliveries"
    :label="t('menu.items.deliveries')"
    :columns="columns"
    :numeric-columns="DELIVERY_FIGURES"
    :rows="deliveryPage?.items"
    :total="deliveryPage?.total ?? 0"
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
      <ExportButton :name="t('menu.items.deliveries')" :load="exportFile" />
    </template>
    <template #filters>
      <SearchField
        class="w-full sm:w-84"
        :text="query.q ?? ''"
        :label="t('deliveries.search')"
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
        :label="t('deliveries.status')"
        :any-label="t('deliveries.anyStatus')"
        :options="statuses"
        :selected="query.status"
        @select="change({ status: $event })"
      />
      <DateFilter :label="t('deliveries.postedFrom')" :date="query.from" @select="change({ from: $event })" />
      <DateFilter :label="t('deliveries.postedTo')" :date="query.to" @select="change({ to: $event })" />
    </template>
    <template #totals>
      <ListTotal v-if="deliveryPage" :label="t('deliveries.revenue')" :amount="deliveryPage.revenue" />
      <ListTotal
        v-if="deliveryPage?.cost !== undefined"
        :label="t('deliveries.grossProfit')"
        :amount="deliveryPage.revenue - deliveryPage.cost"
      />
    </template>
  </DataTable>
</template>
