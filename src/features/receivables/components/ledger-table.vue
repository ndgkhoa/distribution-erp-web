<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { CustomerLedger, LedgerEntry } from '@/shared/api/generated/types.gen'
import DocumentLink from '@/shared/components/document-link.vue'
import { useLocalDate } from '@/shared/composables/use-local-date'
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

defineProps<{ ledger: CustomerLedger }>()

const LISTS = {
  delivery: '/deliveries',
  delivery_cancelled: '/deliveries',
  payment: '/payments',
  payment_cancelled: '/payments',
} as const

const { t } = useI18n()
const { formatDateTime } = useLocalDate()
const { formatMoney } = useMoney()

function toPath({ kind, document }: LedgerEntry): string {
  return `${LISTS[kind]}/${document.id}`
}
</script>

<template>
  <div class="overflow-hidden rounded-lg border bg-card">
    <Table>
      <TableCaption class="sr-only">{{ t('receivables.ledger') }}</TableCaption>
      <TableHeader class="bg-muted/50">
        <TableRow class="hover:bg-transparent">
          <TableHead class="px-4">{{ t('receivables.at') }}</TableHead>
          <TableHead class="px-4">{{ t('receivables.document') }}</TableHead>
          <TableHead class="px-4">{{ t('receivables.description') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('receivables.increase') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('receivables.decrease') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('receivables.balance') }}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody class="tabular-nums">
        <TableRow class="font-medium">
          <TableCell class="h-11 px-4 py-1" colspan="5">{{ t('receivables.opening') }}</TableCell>
          <TableCell class="px-4 text-right">{{ formatMoney(ledger.opening) }}</TableCell>
        </TableRow>
        <TableRow v-for="entry in ledger.entries" :key="`${entry.kind}:${entry.document.id}`">
          <TableCell class="h-11 px-4 py-1">{{ formatDateTime(entry.at) }}</TableCell>
          <TableCell class="px-4">
            <DocumentLink :to="toPath(entry)" :number="entry.document.name" />
          </TableCell>
          <TableCell class="px-4">{{ t(`receivables.kinds.${entry.kind}`) }}</TableCell>
          <TableCell class="px-4 text-right">
            {{ entry.increase > 0 ? formatMoney(entry.increase) : '' }}
          </TableCell>
          <TableCell class="px-4 text-right">
            {{ entry.decrease > 0 ? formatMoney(entry.decrease) : '' }}
          </TableCell>
          <TableCell class="px-4 text-right">{{ formatMoney(entry.balance) }}</TableCell>
        </TableRow>
        <TableRow class="bg-muted/50 font-semibold">
          <TableCell class="h-11 px-4 py-1" colspan="3">{{ t('receivables.closing') }}</TableCell>
          <TableCell class="px-4 text-right">{{ formatMoney(ledger.increase) }}</TableCell>
          <TableCell class="px-4 text-right">{{ formatMoney(ledger.decrease) }}</TableCell>
          <TableCell class="px-4 text-right">{{ formatMoney(ledger.closing) }}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
    <p v-if="ledger.closing < 0" class="border-t px-4 py-3 text-sm text-muted-foreground">
      {{ t('receivables.negativeBalance') }}
    </p>
  </div>
</template>
