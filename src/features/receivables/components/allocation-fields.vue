<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import DueDate from '@/features/receivables/components/due-date.vue'
import type { AllocationRow } from '@/features/receivables/schemas/payment-form-schema'
import NumberCell from '@/shared/components/number-cell.vue'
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

defineProps<{ rowErrors: ReadonlyMap<number, string> }>()
const rows = defineModel<readonly AllocationRow[]>({ required: true })

const { t } = useI18n()
const { formatMoney } = useMoney()

function change(index: number, amount: string): void {
  rows.value = rows.value.map((row, position) => (position === index ? { ...row, amount } : row))
}
</script>

<template>
  <Table class="border-t">
    <TableCaption class="sr-only">{{ t('payments.debts') }}</TableCaption>
    <TableHeader class="bg-muted/50">
      <TableRow class="hover:bg-transparent">
        <TableHead class="px-4">{{ t('payments.delivery') }}</TableHead>
        <TableHead class="px-4">{{ t('payments.dueOn') }}</TableHead>
        <TableHead class="px-4 text-right">{{ t('payments.open') }}</TableHead>
        <TableHead class="px-4 text-right">{{ t('payments.applied') }}</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody class="tabular-nums">
      <TableRow v-for="(row, index) in rows" :key="row.delivery.id">
        <TableCell class="px-4 py-2">
          <span class="grid">
            <span class="font-medium">{{ row.delivery.name }}</span>
            <span v-if="rowErrors.has(index)" role="alert" class="text-xs text-destructive">
              {{ rowErrors.get(index) }}
            </span>
          </span>
        </TableCell>
        <TableCell class="px-4"><DueDate v-if="row.due_on" :date="row.due_on" is-open /></TableCell>
        <TableCell class="px-4 text-right">{{ formatMoney(row.open) }}</TableCell>
        <TableCell class="px-4 py-2">
          <NumberCell
            class="w-36"
            :model-value="row.amount"
            :label="t('payments.appliedTo', { number: row.delivery.name })"
            :is-invalid="rowErrors.has(index)"
            @update:model-value="change(index, $event)"
          />
        </TableCell>
      </TableRow>
    </TableBody>
  </Table>
</template>
