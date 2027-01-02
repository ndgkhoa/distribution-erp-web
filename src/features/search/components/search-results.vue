<script setup lang="ts">
import {
  ArrowLeftRight,
  Banknote,
  Building2,
  ClipboardList,
  Package,
  PackageCheck,
  ReceiptText,
  ShoppingCart,
  Truck,
} from '@lucide/vue'
import { ListboxGroup, ListboxGroupLabel, ListboxItem } from 'reka-ui'
import type { Component } from 'vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { SearchHit, SearchKind } from '@/shared/api/generated/types.gen'

const props = defineProps<{ hits: readonly SearchHit[] }>()

defineEmits<{ open: [path: string] }>()

const KINDS: Readonly<Record<SearchKind, { readonly icon: Component; readonly path: string }>> = {
  product: { icon: Package, path: '/products' },
  partner: { icon: Building2, path: '/partners' },
  purchase_order: { icon: ShoppingCart, path: '/purchase-orders' },
  goods_receipt: { icon: PackageCheck, path: '/receipts' },
  sales_order: { icon: ReceiptText, path: '/sales-orders' },
  delivery: { icon: Truck, path: '/deliveries' },
  payment: { icon: Banknote, path: '/payments' },
  stock_transfer: { icon: ArrowLeftRight, path: '/stock/transfers' },
  stock_count: { icon: ClipboardList, path: '/stock/counts' },
}

const { t } = useI18n()
const groups = computed(() =>
  [...new Set(props.hits.map(({ kind }) => kind))].map((kind) => ({
    kind,
    ...KINDS[kind],
    hits: props.hits.filter((hit) => hit.kind === kind),
  })),
)
</script>

<template>
  <ListboxGroup v-for="group in groups" :key="group.kind" class="p-1">
    <ListboxGroupLabel class="px-2 py-1.5 text-xs font-medium text-muted-foreground">
      {{ t(`search.kinds.${group.kind}`) }}
    </ListboxGroupLabel>
    <ListboxItem
      v-for="hit in group.hits"
      :key="hit.id"
      :value="`${hit.kind}/${hit.id}`"
      class="flex min-h-10 cursor-pointer items-center gap-3 rounded-sm px-2 py-1.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
      @select="$emit('open', `${group.path}/${hit.id}`)"
    >
      <component :is="group.icon" aria-hidden="true" class="size-4 shrink-0 text-muted-foreground" />
      <span class="flex min-w-0 flex-1 flex-col sm:flex-row sm:justify-between sm:gap-3">
        <span class="font-medium">{{ hit.title }}</span>
        <span class="truncate text-muted-foreground">{{ hit.detail }}</span>
      </span>
    </ListboxItem>
  </ListboxGroup>
</template>
