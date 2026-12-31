<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Product } from '@/shared/api/generated/types.gen'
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

const props = defineProps<{ product: Product }>()

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const units = computed(() => [
  { unit: props.product.base_unit, factor: 1 },
  ...props.product.conversions.toSorted((a, b) => a.factor - b.factor),
])
</script>

<template>
  <section class="overflow-hidden rounded-lg border bg-card">
    <div class="grid gap-1 border-b bg-muted/50 px-4 py-3">
      <h2 class="text-base font-semibold">{{ t('products.sections.prices') }}</h2>
      <p class="text-sm text-muted-foreground">{{ t('products.unitPricesHint') }}</p>
    </div>
    <Table>
      <TableCaption class="sr-only">{{ t('products.sections.prices') }}</TableCaption>
      <TableHeader>
        <TableRow class="hover:bg-transparent">
          <TableHead class="px-4">{{ t('products.unit') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('products.factor') }}</TableHead>
          <TableHead v-if="product.purchase_price !== undefined" class="px-4 text-right">
            {{ t('products.purchasePrice') }}
          </TableHead>
          <TableHead class="px-4 text-right">{{ t('products.salePrice') }}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody class="tabular-nums">
        <TableRow v-for="{ unit, factor } in units" :key="unit.id">
          <TableCell class="h-11 px-4 font-medium">{{ unit.name }}</TableCell>
          <TableCell class="px-4 text-right">{{ n(factor) }}</TableCell>
          <TableCell v-if="product.purchase_price !== undefined" class="px-4 text-right">
            {{ formatMoney(product.purchase_price * factor) }}
          </TableCell>
          <TableCell class="px-4 text-right">{{ formatMoney(product.sale_price * factor) }}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </section>
</template>
