<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import AllocationFields from '@/features/receivables/components/allocation-fields.vue'
import type { AllocationRow } from '@/features/receivables/schemas/payment-form-schema'
import { sumRows } from '@/features/receivables/schemas/payment-form-schema'
import FieldError from '@/shared/components/field-error.vue'
import ListTotal from '@/shared/components/list-total.vue'

const props = defineProps<{
  amount: number
  emptyText: string
  rowErrors: ReadonlyMap<number, string>
  sumError: string | undefined
}>()
const rows = defineModel<readonly AllocationRow[]>({ required: true })
defineSlots<{ default?: () => unknown }>()
const { t } = useI18n()
const prepaid = computed(() =>
  Number.isNaN(props.amount) ? 0 : Math.max(props.amount - sumRows(rows.value), 0),
)
</script>

<template>
  <section class="overflow-hidden rounded-lg border bg-card">
    <div class="flex flex-wrap items-start justify-between gap-2 p-4 md:p-6">
      <div class="grid gap-1">
        <h2 class="text-base font-semibold">{{ t('payments.debts') }}</h2>
        <p class="text-sm text-muted-foreground">
          {{ rows.length > 0 ? t('payments.debtsHint') : emptyText }}
        </p>
        <FieldError v-if="sumError" :message="sumError" />
      </div>
      <slot />
    </div>
    <AllocationFields v-if="rows.length > 0" v-model="rows" :row-errors="rowErrors" />
    <div class="flex justify-end border-t px-4 py-3 text-sm tabular-nums">
      <ListTotal :label="t('payments.leftOver')" :amount="prepaid" />
    </div>
  </section>
</template>
