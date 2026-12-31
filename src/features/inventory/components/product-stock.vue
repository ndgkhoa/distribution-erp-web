<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import StockLevelBadge from '@/features/inventory/components/stock-level-badge.vue'
import { useStockList } from '@/features/inventory/composables/use-stock-list'
import type { Product } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'
import { useMoney } from '@/shared/composables/use-money'
import { Button } from '@/shared/ui/button'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

const props = defineProps<{ product: Product }>()

const PAGE_SIZE = 100

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const { stockPage, error, reload } = useStockList(() => ({
  product_id: props.product.id,
  page_size: PAGE_SIZE,
}))
</script>

<template>
  <section class="overflow-hidden rounded-lg border bg-card">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/50 px-4 py-2">
      <h2 class="text-base font-semibold">{{ t('menu.items.stock') }}</h2>
      <Button variant="outline" size="sm" as-child>
        <RouterLink :to="{ path: '/stock/movements', query: { q: product.sku } }">
          {{ t('stock.showMovements') }}
        </RouterLink>
      </Button>
    </div>
    <QueryState :is-loading="!stockPage && !error" :error="error" @retry="reload">
      <p v-if="stockPage?.items.length === 0" class="px-4 py-3 text-sm text-muted-foreground">
        {{ t('stock.levels.out') }}
      </p>
      <Table v-else>
        <TableCaption class="sr-only">{{ t('menu.items.stock') }}</TableCaption>
        <TableHeader>
          <TableRow class="hover:bg-transparent">
            <TableHead class="px-4">{{ t('stock.warehouse') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('stock.onHand') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('stock.reserved') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('stock.available') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('stock.incoming') }}</TableHead>
            <TableHead v-if="product.purchase_price !== undefined" class="px-4 text-right">
              {{ t('stock.averageCost') }}
            </TableHead>
            <TableHead class="px-4">{{ t('stock.level') }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody class="tabular-nums">
          <TableRow v-for="line in stockPage?.items" :key="line.warehouse.id">
            <TableCell class="h-11 px-4 font-medium">{{ line.warehouse.name }}</TableCell>
            <TableCell class="px-4 text-right">{{ n(line.on_hand) }}</TableCell>
            <TableCell class="px-4 text-right">{{ n(line.reserved) }}</TableCell>
            <TableCell class="px-4 text-right">{{ n(line.available) }}</TableCell>
            <TableCell class="px-4 text-right">{{ n(line.incoming) }}</TableCell>
            <TableCell v-if="line.average_cost !== undefined" class="px-4 text-right">
              {{ formatMoney(line.average_cost) }}
            </TableCell>
            <TableCell class="px-4"><StockLevelBadge :line="line" /></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </QueryState>
  </section>
</template>
