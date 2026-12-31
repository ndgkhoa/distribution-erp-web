<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/shared/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

const props = defineProps<{ page: number; pageSize: number; total: number }>()

defineEmits<{ changePage: [page: number]; changePageSize: [pageSize: number] }>()

const PAGE_SIZES = [10, 20, 50, 100]

const { t, n } = useI18n()
const pageCount = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
const range = computed(() => {
  const start = (props.page - 1) * props.pageSize
  return { from: n(start + 1), to: n(Math.min(start + props.pageSize, props.total)), total: n(props.total) }
})
const pageSizes = computed(() =>
  [...new Set([...PAGE_SIZES, props.pageSize])].toSorted((first, second) => first - second),
)
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm tabular-nums">
    <p role="status" class="text-muted-foreground">{{ t('list.range', range) }}</p>
    <div class="flex items-center gap-2">
      <Select :model-value="String(pageSize)" @update:model-value="$emit('changePageSize', Number($event))">
        <SelectTrigger class="bg-card" :aria-label="t('list.pageSize')"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="size in pageSizes" :key="size" :value="String(size)">
            {{ t('list.perPage', { size }) }}
          </SelectItem>
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        size="icon"
        type="button"
        :aria-label="t('list.previousPage')"
        :disabled="page <= 1"
        @click="$emit('changePage', page - 1)"
      >
        <ChevronLeft aria-hidden="true" />
      </Button>
      <span class="px-1">{{ t('list.page', { page, pageCount }) }}</span>
      <Button
        variant="outline"
        size="icon"
        type="button"
        :aria-label="t('list.nextPage')"
        :disabled="page >= pageCount"
        @click="$emit('changePage', page + 1)"
      >
        <ChevronRight aria-hidden="true" />
      </Button>
    </div>
  </div>
</template>
