<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { createProductColumns, PRICE_COLUMNS } from '@/features/catalog/columns/product-columns'
import ProductActions from '@/features/catalog/components/product-actions.vue'
import { useProductChoices } from '@/features/catalog/composables/use-product-choices'
import { useProductList } from '@/features/catalog/composables/use-product-list'
import { zListProductsQuery, zProductStatus } from '@/shared/api/generated/zod.gen'
import DataTable from '@/shared/components/data-table/data-table.vue'
import ExportButton from '@/shared/components/export-button.vue'
import SearchField from '@/shared/components/search-field.vue'
import SelectFilter from '@/shared/components/select-filter.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { useListQuery } from '@/shared/composables/use-list-query'
import { useMoney } from '@/shared/composables/use-money'

const { t } = useI18n()
const { formatMoney } = useMoney()
const { can } = useCurrentUser()
const { choices } = useProductChoices()
const { query, hasFilters, change, search, clearFilters } = useListQuery(zListProductsQuery)
const { productPage, isFetching, error, reload, exportFile } = useProductList(query)
const columns = computed(() => createProductColumns({ t, formatMoney, canSeeCost: can('product.cost') }))
const categories = computed(
  () => choices.value?.categories.map(({ id, name }) => ({ value: id, label: name })) ?? [],
)
const statuses = computed(() =>
  zProductStatus.options.map((status) => ({ value: status, label: t(`products.statuses.${status}`) })),
)
</script>

<template>
  <DataTable
    name="products"
    :label="t('menu.items.products')"
    :columns="columns"
    :numeric-columns="PRICE_COLUMNS"
    :rows="productPage?.items"
    :total="productPage?.total ?? 0"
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
      <ExportButton :name="t('menu.items.products')" :load="exportFile" />
    </template>
    <template #filters>
      <SearchField
        class="w-full sm:w-72"
        :text="query.q ?? ''"
        :label="t('products.search')"
        @search="search"
      />
      <SelectFilter
        :label="t('products.category')"
        :any-label="t('products.anyCategory')"
        :options="categories"
        :selected="query.category_id"
        @select="change({ category_id: $event })"
      />
      <SelectFilter
        :label="t('products.status')"
        :any-label="t('products.anyStatus')"
        :options="statuses"
        :selected="query.status"
        @select="change({ status: $event })"
      />
    </template>
    <template v-if="can('product.write')" #actions="{ row }"><ProductActions :product="row" /></template>
  </DataTable>
</template>
