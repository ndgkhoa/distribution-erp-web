<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { GoodsReceiptFormLine } from '@/features/purchasing/schemas/goods-receipt-form-schema'
import NumberCell from '@/shared/components/number-cell.vue'
import ProductLink from '@/shared/components/product-link.vue'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

defineProps<{ lineErrors: ReadonlyMap<number, string> }>()
const lines = defineModel<GoodsReceiptFormLine[]>({ required: true })

const { t, n } = useI18n()

function change(index: number, changes: Partial<GoodsReceiptFormLine>): void {
  lines.value = lines.value.map((line, position) => (position === index ? { ...line, ...changes } : line))
}
</script>

<template>
  <Table class="border-t">
    <TableCaption class="sr-only">{{ t('receipts.goods') }}</TableCaption>
    <TableHeader class="bg-muted/50">
      <TableRow class="hover:bg-transparent">
        <TableHead class="px-4">{{ t('orders.product') }}</TableHead>
        <TableHead class="px-4 text-right">{{ t('orders.open') }}</TableHead>
        <TableHead class="px-4 text-right">{{ t('receipts.accepted') }}</TableHead>
        <TableHead class="px-4 text-right">{{ t('receipts.rejected') }}</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow v-for="(line, index) in lines" :key="line.product.id">
        <TableCell class="px-4 py-2">
          <ProductLink :product="line.product" />
          <span v-if="lineErrors.has(index)" role="alert" class="text-xs text-destructive">
            {{ lineErrors.get(index) }}
          </span>
        </TableCell>
        <TableCell class="px-4 text-right tabular-nums">{{ n(line.open) }}</TableCell>
        <TableCell class="px-4 py-2">
          <NumberCell
            class="ml-auto w-24"
            :model-value="line.accepted"
            :label="t('receipts.acceptedOf', { name: line.product.name })"
            :is-invalid="lineErrors.has(index)"
            @update:model-value="change(index, { accepted: $event })"
          />
        </TableCell>
        <TableCell class="px-4 py-2">
          <NumberCell
            class="ml-auto w-24"
            :model-value="line.rejected"
            :label="t('receipts.rejectedOf', { name: line.product.name })"
            :is-invalid="lineErrors.has(index)"
            @update:model-value="change(index, { rejected: $event })"
          />
        </TableCell>
      </TableRow>
    </TableBody>
  </Table>
</template>
