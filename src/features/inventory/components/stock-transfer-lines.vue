<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import StockProductLink from '@/features/inventory/components/stock-product-link.vue'
import type { StockTransfer } from '@/shared/api/generated/types.gen'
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

const props = defineProps<{ transfer: StockTransfer }>()

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const showsAvailable = computed(
  () =>
    props.transfer.status === 'draft' &&
    props.transfer.lines.some(({ available }) => available !== undefined),
)
const showsValue = computed(() => props.transfer.lines.some(({ value }) => value !== undefined))
</script>

<template>
  <div class="overflow-hidden rounded-lg border bg-card">
    <Table>
      <TableCaption class="sr-only">{{ t('transfers.goods') }}</TableCaption>
      <TableHeader class="bg-muted/50">
        <TableRow class="hover:bg-transparent">
          <TableHead class="px-4">{{ t('stock.product') }}</TableHead>
          <TableHead v-if="showsAvailable" class="px-4 text-right">{{ t('transfers.available') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('transfers.quantity') }}</TableHead>
          <TableHead v-if="showsValue" class="px-4 text-right">{{ t('stock.value') }}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody class="tabular-nums">
        <TableRow v-for="line in transfer.lines" :key="line.product.id">
          <TableCell class="h-11 px-4 py-1"><StockProductLink :product="line.product" /></TableCell>
          <TableCell v-if="showsAvailable" class="px-4 text-right">{{ n(line.available ?? 0) }}</TableCell>
          <TableCell class="px-4 text-right font-medium">{{ n(line.quantity) }}</TableCell>
          <TableCell v-if="showsValue" class="px-4 text-right">{{ formatMoney(line.value ?? 0) }}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
