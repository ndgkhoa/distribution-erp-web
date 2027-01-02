<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import DueDate from '@/features/receivables/components/due-date.vue'
import { useOpenDebts } from '@/features/receivables/composables/use-open-debts'
import ListTotal from '@/shared/components/list-total.vue'
import QueryState from '@/shared/components/query-state.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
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

const props = defineProps<{ customerId: string }>()

const { t } = useI18n()
const { formatMoney } = useMoney()
const { can } = useCurrentUser()
const { data: debts, isPending, error, refetch } = useOpenDebts(() => props.customerId)
const owed = computed(() => debts.value?.items.reduce((sum, { open }) => sum + open, 0) ?? 0)
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <section v-if="debts" class="overflow-hidden rounded-lg border bg-card">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b bg-muted/50 px-4 py-3">
        <h2 class="text-base font-semibold">{{ t('payments.receivables') }}</h2>
        <div class="flex flex-wrap gap-x-6 text-sm tabular-nums">
          <ListTotal :label="t('payments.owed')" :amount="owed" />
          <ListTotal :label="t('payments.prepaid')" :amount="debts.prepaid" />
          <RouterLink
            v-if="can('payment.read')"
            :to="`/receivables/${customerId}`"
            class="rounded-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {{ t('receivables.openLedger') }}
          </RouterLink>
        </div>
      </div>
      <p v-if="debts.items.length === 0" class="px-4 py-3 text-sm text-muted-foreground">
        {{ t('payments.nothingOwed') }}
      </p>
      <Table v-else>
        <TableCaption class="sr-only">{{ t('payments.receivables') }}</TableCaption>
        <TableHeader>
          <TableRow class="hover:bg-transparent">
            <TableHead class="px-4">{{ t('payments.delivery') }}</TableHead>
            <TableHead class="px-4">{{ t('payments.dueOn') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('payments.debt') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('payments.paid') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('payments.open') }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody class="tabular-nums">
          <TableRow v-for="debt in debts.items" :key="debt.delivery.id">
            <TableCell class="h-11 px-4 py-1 font-medium">{{ debt.delivery.name }}</TableCell>
            <TableCell class="px-4"><DueDate :date="debt.due_on" is-open /></TableCell>
            <TableCell class="px-4 text-right">{{ formatMoney(debt.amount) }}</TableCell>
            <TableCell class="px-4 text-right">{{ formatMoney(debt.paid) }}</TableCell>
            <TableCell class="px-4 text-right font-medium">{{ formatMoney(debt.open) }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </section>
  </QueryState>
</template>
