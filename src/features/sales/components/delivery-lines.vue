<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Delivery } from '@/shared/api/generated/types.gen'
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

const props = defineProps<{ delivery: Delivery }>()

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const showsRevenue = computed(() => props.delivery.status === 'posted')
const showsValue = computed(() => props.delivery.lines.some(({ value }) => value !== undefined))
</script>

<template>
  <div class="overflow-hidden rounded-lg border bg-card">
    <Table>
      <TableCaption class="sr-only">{{ t('deliveries.goods') }}</TableCaption>
      <TableHeader class="bg-muted/50">
        <TableRow class="hover:bg-transparent">
          <TableHead class="px-4">{{ t('orders.product') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('deliveries.requested') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('deliveries.quantity') }}</TableHead>
          <TableHead v-if="showsRevenue" class="px-4 text-right">{{ t('deliveries.revenue') }}</TableHead>
          <TableHead v-if="showsValue" class="px-4 text-right">{{ t('deliveries.cost') }}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody class="tabular-nums">
        <TableRow v-for="line in delivery.lines" :key="line.product.id">
          <TableCell class="h-11 px-4 py-1"><ProductLink :product="line.product" /></TableCell>
          <TableCell class="px-4 text-right">{{ n(line.requested) }}</TableCell>
          <TableCell class="px-4 text-right font-medium">{{ n(line.quantity) }}</TableCell>
          <TableCell v-if="showsRevenue" class="px-4 text-right">{{
            formatMoney(line.revenue ?? 0)
          }}</TableCell>
          <TableCell v-if="showsValue" class="px-4 text-right">{{ formatMoney(line.value ?? 0) }}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
