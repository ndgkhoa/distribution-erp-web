<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { SalesOrder, SalesOrderLine } from '@/shared/api/generated/types.gen'
import OrderTotals from '@/shared/components/order-totals.vue'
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

const props = defineProps<{ order: SalesOrder }>()

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const isDraft = computed(() => props.order.status === 'draft')

function describeBase({ factor, ordered, product }: SalesOrderLine): string {
  return factor > 1 ? t('orders.inBaseUnit', { quantity: n(ordered), unit: product.unit }) : ''
}

function isShort({ open, available = 0 }: SalesOrderLine): boolean {
  return open > available
}
</script>

<template>
  <section class="overflow-hidden rounded-lg border bg-card">
    <Table>
      <TableCaption class="sr-only">{{ t('orders.goods') }}</TableCaption>
      <TableHeader class="bg-muted/50">
        <TableRow class="hover:bg-transparent">
          <TableHead class="px-4">{{ t('orders.product') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('orders.quantity') }}</TableHead>
          <TableHead v-if="isDraft" class="px-4 text-right">{{ t('sales.available') }}</TableHead>
          <template v-else>
            <TableHead class="px-4 text-right">{{ t('sales.delivered') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('sales.open') }}</TableHead>
          </template>
          <TableHead class="px-4 text-right">{{ t('orders.unitPrice') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('orders.discount') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('orders.vat') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('orders.amount') }}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody class="tabular-nums">
        <TableRow v-for="line in order.lines" :key="line.product.id">
          <TableCell class="px-4 py-1"><ProductLink :product="line.product" /></TableCell>
          <TableCell class="px-4 py-1 text-right">
            <span class="grid">
              <span class="font-medium">{{ n(line.quantity) }} {{ line.unit.name }}</span>
              <span class="text-xs text-muted-foreground">{{ describeBase(line) }}</span>
            </span>
          </TableCell>
          <TableCell v-if="isDraft" class="px-4 text-right">
            <span class="grid justify-items-end">
              {{ n(line.available ?? 0) }}
              <span v-if="isShort(line)" class="text-xs font-medium text-destructive">
                {{ t('sales.shortBy', { quantity: n(line.open - (line.available ?? 0)) }) }}
              </span>
            </span>
          </TableCell>
          <template v-else>
            <TableCell class="px-4 text-right">{{ n(line.delivered) }}</TableCell>
            <TableCell class="px-4 text-right">{{ n(line.open) }}</TableCell>
          </template>
          <TableCell class="px-4 text-right">{{ formatMoney(line.unit_price) }}</TableCell>
          <TableCell class="px-4 text-right">
            {{ t('orders.percent', { percent: n(line.discount_percent) }) }}
          </TableCell>
          <TableCell class="px-4 text-right">
            {{ t('orders.percent', { percent: n(line.vat_percent) }) }}
          </TableCell>
          <TableCell class="px-4 text-right font-medium">{{ formatMoney(line.amount) }}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
    <div class="border-t p-4"><OrderTotals :totals="order.totals" /></div>
  </section>
</template>
