<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import OrderTotals from '@/features/purchasing/components/order-totals.vue'
import type { PurchaseOrder, PurchaseOrderLine } from '@/shared/api/generated/types.gen'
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

const props = defineProps<{ order: PurchaseOrder }>()

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const seesCost = computed(() => props.order.totals !== undefined)

function describeBase({ factor, ordered, product }: PurchaseOrderLine): string {
  return factor > 1 ? t('orders.inBaseUnit', { quantity: n(ordered), unit: product.unit }) : ''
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
          <TableHead class="px-4 text-right">{{ t('orders.received') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('orders.open') }}</TableHead>
          <template v-if="seesCost">
            <TableHead class="px-4 text-right">{{ t('orders.unitPrice') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('orders.discount') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('orders.vat') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('orders.amount') }}</TableHead>
          </template>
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
          <TableCell class="px-4 text-right">{{ n(line.received) }}</TableCell>
          <TableCell class="px-4 text-right">{{ n(line.open) }}</TableCell>
          <template v-if="seesCost">
            <TableCell class="px-4 text-right">{{ formatMoney(line.unit_price ?? 0) }}</TableCell>
            <TableCell class="px-4 text-right">
              {{ t('orders.percent', { percent: n(line.discount_percent ?? 0) }) }}
            </TableCell>
            <TableCell class="px-4 text-right">
              {{ t('orders.percent', { percent: n(line.vat_percent) }) }}
            </TableCell>
            <TableCell class="px-4 text-right font-medium">{{ formatMoney(line.amount ?? 0) }}</TableCell>
          </template>
        </TableRow>
      </TableBody>
    </Table>
    <div v-if="order.totals" class="border-t p-4"><OrderTotals :totals="order.totals" /></div>
  </section>
</template>
