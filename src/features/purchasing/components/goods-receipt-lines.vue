<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { GoodsReceipt } from '@/shared/api/generated/types.gen'
import ProductLink from '@/shared/components/product-link.vue'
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

const props = defineProps<{ receipt: GoodsReceipt }>()

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const showsValue = computed(() => props.receipt.lines.some(({ value }) => value !== undefined))
</script>

<template>
  <div class="overflow-hidden rounded-lg border bg-card">
    <Table>
      <TableCaption class="sr-only">{{ t('receipts.goods') }}</TableCaption>
      <TableHeader class="bg-muted/50">
        <TableRow class="hover:bg-transparent">
          <TableHead class="px-4">{{ t('orders.product') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('receipts.ordered') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('receipts.accepted') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('receipts.rejected') }}</TableHead>
          <TableHead v-if="showsValue" class="px-4 text-right">{{ t('stock.value') }}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody class="tabular-nums">
        <TableRow v-for="line in receipt.lines" :key="line.product.id">
          <TableCell class="h-11 px-4 py-1"><ProductLink :product="line.product" /></TableCell>
          <TableCell class="px-4 text-right">{{ n(line.ordered) }}</TableCell>
          <TableCell class="px-4 text-right font-medium">{{ n(line.accepted) }}</TableCell>
          <TableCell class="px-4 text-right" :class="line.rejected > 0 && 'text-destructive'">
            {{ n(line.rejected) }}
          </TableCell>
          <TableCell v-if="showsValue" class="px-4 text-right">{{ formatMoney(line.value ?? 0) }}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
