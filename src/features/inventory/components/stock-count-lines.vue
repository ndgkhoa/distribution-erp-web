<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import StockProductLink from '@/features/inventory/components/stock-product-link.vue'
import type { StockCount } from '@/shared/api/generated/types.gen'
import { useMoney } from '@/shared/composables/use-money'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

const props = defineProps<{ count: StockCount }>()

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const lines = computed(() =>
  props.count.lines.toSorted((a, b) => Number(Boolean(b.difference)) - Number(Boolean(a.difference))),
)
const showsValue = computed(() => props.count.estimated_value !== undefined)

function formatDifference(difference: number | null): string {
  return difference === null ? t('counts.notCounted') : n(difference, { signDisplay: 'exceptZero' })
}
</script>

<template>
  <div class="overflow-hidden rounded-lg border bg-card">
    <Table>
      <TableCaption class="sr-only">{{ t('counts.products') }}</TableCaption>
      <TableHeader class="bg-muted/50">
        <TableRow class="hover:bg-transparent">
          <TableHead class="px-4">{{ t('stock.product') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('counts.recorded') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('counts.counted') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('counts.difference') }}</TableHead>
          <TableHead v-if="showsValue" class="px-4 text-right">{{ t('counts.estimatedValue') }}</TableHead>
          <TableHead class="px-4">{{ t('reason') }}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="line in lines" :key="line.product.id">
          <TableCell class="h-11 px-4 py-1"><StockProductLink :product="line.product" /></TableCell>
          <TableCell class="px-4 text-right tabular-nums">{{ n(line.recorded) }}</TableCell>
          <TableCell class="px-4 text-right tabular-nums">
            {{ line.counted === null ? '' : n(line.counted) }}
          </TableCell>
          <TableCell
            class="px-4 text-right tabular-nums"
            :class="line.difference ? 'font-semibold' : 'text-muted-foreground'"
          >
            {{ formatDifference(line.difference) }}
          </TableCell>
          <TableCell v-if="showsValue" class="px-4 text-right tabular-nums">
            {{ line.difference ? formatMoney(line.estimated_value ?? 0) : '' }}
          </TableCell>
          <TableCell class="min-w-48 px-4 whitespace-normal">{{ line.reason }}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
