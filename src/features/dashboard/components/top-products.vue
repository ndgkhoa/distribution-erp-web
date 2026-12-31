<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { ProductSales } from '@/shared/api/generated/types.gen'
import ProductLink from '@/shared/components/product-link.vue'
import { useMoney } from '@/shared/composables/use-money'

const props = defineProps<{ products: readonly ProductSales[] }>()

const PERCENT = 100

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const highest = computed(() => props.products[0]?.revenue ?? 0)

function toWidth(revenue: number): string {
  return `${highest.value > 0 ? (revenue / highest.value) * PERCENT : 0}%`
}
</script>

<template>
  <section class="rounded-lg border bg-card" aria-labelledby="top-title">
    <h2 id="top-title" class="border-b px-4 py-3 font-semibold">{{ t('dashboard.topProducts') }}</h2>
    <p v-if="products.length === 0" class="px-4 py-6 text-sm text-muted-foreground">
      {{ t('dashboard.noSales') }}
    </p>
    <ol v-else class="grid grid-cols-1 gap-4 p-4">
      <li
        v-for="{ product, quantity, revenue } in products"
        :key="product.id"
        class="grid grid-cols-1 gap-1.5 text-sm"
      >
        <div class="flex items-start justify-between gap-4">
          <ProductLink class="min-w-0!" :product="product" />
          <div class="shrink-0 text-right">
            <p class="font-medium">{{ formatMoney(revenue) }}</p>
            <p class="text-xs text-muted-foreground">{{ n(quantity) }} {{ product.unit }}</p>
          </div>
        </div>
        <div aria-hidden="true" class="h-1.5 rounded-full bg-muted">
          <div class="h-full rounded-full bg-chart-1" :style="{ width: toWidth(revenue) }" />
        </div>
      </li>
    </ol>
  </section>
</template>
