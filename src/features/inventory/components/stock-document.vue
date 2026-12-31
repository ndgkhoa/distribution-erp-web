<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Permission, StockDocumentType, StockMovement } from '@/shared/api/generated/types.gen'
import { useCurrentUser } from '@/shared/composables/use-current-user'

const props = defineProps<{ movement: StockMovement }>()

const PLACES: Readonly<
  Record<StockDocumentType, { readonly folder: string; readonly anyOf: readonly Permission[] }>
> = {
  stock_count: { folder: '/stock/counts', anyOf: ['stock.count', 'stock.count.approve'] },
  stock_transfer: { folder: '/stock/transfers', anyOf: ['stock.transfer'] },
  goods_receipt: { folder: '/receipts', anyOf: ['purchase.read'] },
  delivery: { folder: '/deliveries', anyOf: ['sale.read'] },
}

const { t } = useI18n()
const { can } = useCurrentUser()
const path = computed(() => {
  const { document_type, document_id } = props.movement
  const { folder, anyOf } = PLACES[document_type]
  return anyOf.some(can) ? `${folder}/${document_id}` : undefined
})
</script>

<template>
  <span class="grid">
    <RouterLink
      v-if="path"
      :to="path"
      class="justify-self-start rounded-sm font-medium tabular-nums underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {{ movement.document_number }}
    </RouterLink>
    <span v-else class="font-medium tabular-nums">{{ movement.document_number }}</span>
    <span class="text-xs text-muted-foreground">
      {{ t(`stock.documentTypes.${movement.document_type}`) }}
      <template v-if="movement.is_reversal">· {{ t('stock.reversal') }}</template>
    </span>
  </span>
</template>
