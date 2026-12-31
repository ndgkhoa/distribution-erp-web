<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  createStockMovementColumns,
  MOVEMENT_FIGURES,
} from '@/features/inventory/columns/stock-movement-columns'
import { useStockMovementList } from '@/features/inventory/composables/use-stock-movement-list'
import { zListStockMovementsQuery, zStockDocumentType } from '@/shared/api/generated/zod.gen'
import DataTable from '@/shared/components/data-table/data-table.vue'
import DateFilter from '@/shared/components/date-filter.vue'
import ExportButton from '@/shared/components/export-button.vue'
import SearchField from '@/shared/components/search-field.vue'
import SelectFilter from '@/shared/components/select-filter.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { useListQuery } from '@/shared/composables/use-list-query'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { useMoney } from '@/shared/composables/use-money'
import { useWarehouseOptions } from '@/shared/composables/use-warehouse-options'

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const { formatDateTime } = useLocalDate()
const { can } = useCurrentUser()
const { warehouseOptions } = useWarehouseOptions()
const { query, hasFilters, change, search, clearFilters } = useListQuery(zListStockMovementsQuery)
const { movementPage, isFetching, error, reload, exportFile } = useStockMovementList(query)
const columns = computed(() =>
  createStockMovementColumns({
    t,
    formatNumber: (quantity) => n(quantity),
    formatChange: (quantity) => n(quantity, { signDisplay: 'exceptZero' }),
    formatMoney,
    formatDateTime,
    canSeeCost: can('product.cost'),
  }),
)
const documentTypes = computed(() =>
  zStockDocumentType.options.map((type) => ({ value: type, label: t(`stock.documentTypes.${type}`) })),
)
</script>

<template>
  <DataTable
    name="stock-movements"
    :label="t('menu.items.movements')"
    :columns="columns"
    :numeric-columns="MOVEMENT_FIGURES"
    :rows="movementPage?.items"
    :total="movementPage?.total ?? 0"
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
      <ExportButton :name="t('menu.items.movements')" :load="exportFile" />
    </template>
    <template #filters>
      <SearchField
        class="w-full sm:w-80"
        :text="query.q ?? ''"
        :label="t('stock.searchMovements')"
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
        :label="t('stock.documentType')"
        :any-label="t('stock.anyDocumentType')"
        :options="documentTypes"
        :selected="query.document_type"
        @select="change({ document_type: $event })"
      />
      <DateFilter :label="t('stock.from')" :date="query.from" @select="change({ from: $event })" />
      <DateFilter :label="t('stock.to')" :date="query.to" @select="change({ to: $event })" />
    </template>
  </DataTable>
</template>
