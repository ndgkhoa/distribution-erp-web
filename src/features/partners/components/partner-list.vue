<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { createPartnerColumns } from '@/features/partners/columns/partner-columns'
import PartnerActions from '@/features/partners/components/partner-actions.vue'
import { usePartnerList } from '@/features/partners/composables/use-partner-list'
import { usePartnerRoles } from '@/features/partners/composables/use-partner-roles'
import { usePaymentTerms } from '@/features/partners/composables/use-payment-terms'
import { zListPartnersQuery, zPartnerStatus } from '@/shared/api/generated/zod.gen'
import DataTable from '@/shared/components/data-table/data-table.vue'
import ExportButton from '@/shared/components/export-button.vue'
import SearchField from '@/shared/components/search-field.vue'
import SelectFilter from '@/shared/components/select-filter.vue'
import { useListQuery } from '@/shared/composables/use-list-query'

const { t } = useI18n()
const { formatPaymentTerms } = usePaymentTerms()
const { roleOptions } = usePartnerRoles()
const { query, hasFilters, change, search, clearFilters } = useListQuery(zListPartnersQuery)
const { partnerPage, isFetching, error, reload, exportFile } = usePartnerList(query)
const columns = computed(() => createPartnerColumns({ t, formatPaymentTerms }))
const statuses = computed(() =>
  zPartnerStatus.options.map((status) => ({ value: status, label: t(`partners.statuses.${status}`) })),
)
</script>

<template>
  <DataTable
    name="partners"
    :label="t('menu.items.partners')"
    :columns="columns"
    :rows="partnerPage?.items"
    :total="partnerPage?.total ?? 0"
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
      <ExportButton :name="t('menu.items.partners')" :load="exportFile" />
    </template>
    <template #filters>
      <SearchField
        class="w-full sm:w-96"
        :text="query.q ?? ''"
        :label="t('partners.search')"
        @search="search"
      />
      <SelectFilter
        v-if="roleOptions.length > 1"
        :label="t('partners.role')"
        :any-label="t('partners.anyRole')"
        :options="roleOptions"
        :selected="query.role"
        @select="change({ role: $event })"
      />
      <SelectFilter
        :label="t('partners.status')"
        :any-label="t('partners.anyStatus')"
        :options="statuses"
        :selected="query.status"
        @select="change({ status: $event })"
      />
    </template>
    <template #actions="{ row }"><PartnerActions v-if="row.is_editable" :partner="row" /></template>
  </DataTable>
</template>
