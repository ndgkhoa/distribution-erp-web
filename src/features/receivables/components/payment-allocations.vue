<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import DueDate from '@/features/receivables/components/due-date.vue'
import type { Payment } from '@/shared/api/generated/types.gen'
import DocumentLink from '@/shared/components/document-link.vue'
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

defineProps<{ payment: Payment }>()

const { t } = useI18n()
const { formatMoney } = useMoney()
</script>

<template>
  <section class="overflow-hidden rounded-lg border bg-card">
    <h2 class="border-b bg-muted/50 px-4 py-3 text-base font-semibold">{{ t('payments.paidFor') }}</h2>
    <p v-if="payment.allocations.length === 0" class="px-4 py-3 text-sm text-muted-foreground">
      {{ t('payments.paidNothing') }}
    </p>
    <Table v-else>
      <TableCaption class="sr-only">{{ t('payments.paidFor') }}</TableCaption>
      <TableHeader>
        <TableRow class="hover:bg-transparent">
          <TableHead class="px-4">{{ t('payments.delivery') }}</TableHead>
          <TableHead class="px-4">{{ t('payments.dueOn') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('payments.applied') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('payments.stillOpen') }}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody class="tabular-nums">
        <TableRow v-for="allocation in payment.allocations" :key="allocation.delivery.id">
          <TableCell class="h-11 px-4 py-1">
            <DocumentLink :to="`/deliveries/${allocation.delivery.id}`" :number="allocation.delivery.name" />
          </TableCell>
          <TableCell class="px-4">
            <DueDate v-if="allocation.due_on" :date="allocation.due_on" :is-open="allocation.open > 0" />
          </TableCell>
          <TableCell class="px-4 text-right font-medium">{{ formatMoney(allocation.amount) }}</TableCell>
          <TableCell class="px-4 text-right">{{ formatMoney(allocation.open) }}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </section>
</template>
