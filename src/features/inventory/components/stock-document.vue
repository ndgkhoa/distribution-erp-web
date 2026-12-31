<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { StockMovement } from '@/shared/api/generated/types.gen'

defineProps<{ movement: StockMovement }>()

const { t } = useI18n()
</script>

<template>
  <span class="grid">
    <span class="font-medium tabular-nums">{{ movement.document_number }}</span>
    <span class="text-xs text-muted-foreground">
      {{ t(`stock.documentTypes.${movement.document_type}`) }}
      <template v-if="movement.is_reversal">· {{ t('stock.reversal') }}</template>
    </span>
  </span>
</template>
