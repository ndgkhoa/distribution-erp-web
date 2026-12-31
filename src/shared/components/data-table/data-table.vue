<script setup lang="ts" generic="Row extends { readonly id: string }">
import { CircleAlert, Inbox, SearchX } from '@lucide/vue'
import type { ColumnVisibilityState } from '@tanstack/vue-table'
import { FlexRender, useTable } from '@tanstack/vue-table'
import { useLocalStorage } from '@vueuse/core'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import DataTableColumnMenu from '@/shared/components/data-table/data-table-column-menu.vue'
import DataTablePagination from '@/shared/components/data-table/data-table-pagination.vue'
import DataTableSortableHeader from '@/shared/components/data-table/data-table-sortable-header.vue'
import PageState from '@/shared/components/page-state.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import type { ListColumn } from '@/shared/lib/list-table'
import { LIST_TABLE_FEATURES } from '@/shared/lib/list-table'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

const props = defineProps<{
  name: string
  label: string
  columns: ListColumn<Row>[]
  numericColumns?: readonly string[]
  rows: readonly Row[] | undefined
  total: number
  page: number
  pageSize: number
  sort?: string
  isFetching: boolean
  hasFilters: boolean
  error: unknown
}>()
const emit = defineEmits<{
  sort: [sort: string]
  changePage: [page: number]
  changePageSize: [pageSize: number]
  clearFilters: []
  retry: []
}>()
defineSlots<{
  filters?: () => unknown
  tools?: () => unknown
  totals?: () => unknown
  actions?: (props: { row: Row }) => unknown
}>()
const SKELETON_ROWS = 5
const ARIA_SORT = { asc: 'ascending', desc: 'descending', none: undefined } as const

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const visibility = useLocalStorage<ColumnVisibilityState>(() => `columns:${props.name}`, {})
const sorting = computed(() =>
  props.sort ? [{ id: props.sort.replace(/^-/, ''), desc: props.sort.startsWith('-') }] : [],
)
const table = useTable({
  features: LIST_TABLE_FEATURES,
  get columns() {
    return props.columns
  },
  get data() {
    return props.rows ?? []
  },
  getRowId: (row: Row) => row.id,
  manualSorting: true,
  state: {
    get sorting() {
      return sorting.value
    },
    get columnVisibility() {
      return visibility.value
    },
  },
})
const menuColumns = computed(() =>
  table.getAllLeafColumns().map((column) => ({
    id: column.id,
    label: String(column.columnDef.header),
    isVisible: visibility.value[column.id] !== false,
    canHide: column.getCanHide(),
  })),
)
const columnCount = computed(() => menuColumns.value.filter(({ isVisible }) => isVisible).length + 1)

function toggleColumn(id: string): void {
  visibility.value = { ...visibility.value, [id]: visibility.value[id] === false }
}

function isNumeric(id: string): boolean {
  return props.numericColumns?.includes(id) ?? false
}

function sortBy(id: string): void {
  emit('sort', props.sort === id ? `-${id}` : id)
}
</script>

<template>
  <div class="grid grid-cols-1 gap-3">
    <div class="flex flex-wrap items-center gap-2">
      <slot name="filters" />
      <div class="ml-auto flex items-center gap-2">
        <slot v-if="rows?.length" name="tools" />
        <DataTableColumnMenu :columns="menuColumns.filter(({ canHide }) => canHide)" @toggle="toggleColumn" />
      </div>
    </div>
    <div v-if="$slots.totals && rows?.length" class="flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums">
      <slot name="totals" />
    </div>
    <div class="overflow-hidden rounded-lg border bg-card">
      <Table :aria-busy="isFetching">
        <TableCaption class="sr-only">{{ label }}</TableCaption>
        <TableHeader class="bg-muted/50">
          <TableRow v-for="group in table.getHeaderGroups()" :key="group.id" class="hover:bg-transparent">
            <TableHead
              v-for="header in group.headers"
              :key="header.id"
              class="px-4"
              :class="isNumeric(header.column.id) && 'text-right'"
              :aria-sort="ARIA_SORT[header.column.getIsSorted() || 'none']"
            >
              <DataTableSortableHeader
                v-if="header.column.getCanSort()"
                :direction="header.column.getIsSorted()"
                @sort="sortBy(header.column.id)"
              >
                <FlexRender :header="header" />
              </DataTableSortableHeader>
              <FlexRender v-else :header="header" />
            </TableHead>
            <TableHead v-if="$slots.actions" class="w-0 px-4">
              <span class="sr-only">{{ t('list.actions') }}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody class="transition-opacity" :class="isFetching && rows && 'opacity-60'">
          <TableRow v-for="row in table.getRowModel().rows" :key="row.id">
            <TableCell
              v-for="cell in row.getVisibleCells()"
              :key="cell.id"
              class="h-11 px-4 py-1"
              :class="isNumeric(cell.column.id) && 'text-right tabular-nums'"
            >
              <FlexRender :cell="cell" />
            </TableCell>
            <TableCell v-if="$slots.actions" class="px-4 py-1 text-right">
              <slot name="actions" :row="row.original" />
            </TableCell>
          </TableRow>
          <template v-if="!rows && !error">
            <TableRow v-for="index in SKELETON_ROWS" :key="index">
              <TableCell :colspan="columnCount" class="h-11 px-4"><Skeleton class="h-4 w-full" /></TableCell>
            </TableRow>
          </template>
        </TableBody>
      </Table>
      <PageState
        v-if="error && !rows"
        role="alert"
        :icon="CircleAlert"
        :title="t('list.failed')"
        :detail="toMessage(error)"
      >
        <Button variant="outline" type="button" @click="$emit('retry')">{{ t('retry') }}</Button>
      </PageState>
      <PageState v-else-if="rows?.length === 0 && hasFilters" :icon="SearchX" :title="t('list.noResults')">
        <Button variant="outline" type="button" @click="$emit('clearFilters')">
          {{ t('list.clearFilters') }}
        </Button>
      </PageState>
      <PageState v-else-if="rows?.length === 0" :icon="Inbox" :title="t('list.empty')" />
    </div>
    <DataTablePagination
      v-if="rows?.length"
      :page="page"
      :page-size="pageSize"
      :total="total"
      @change-page="$emit('changePage', $event)"
      @change-page-size="$emit('changePageSize', $event)"
    />
  </div>
</template>
