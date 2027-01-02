<script setup lang="ts">
import { ChevronRight, CircleCheck } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import { useWorkItems } from '@/features/dashboard/composables/use-work-items'
import type { WorkKind } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'

const LISTS: Readonly<Record<WorkKind, string>> = {
  purchase_orders_to_approve: '/purchase-orders?status=pending_approval',
  stock_counts_to_approve: '/stock/counts?status=pending_approval',
  sales_orders_to_approve_credit: '/sales-orders?hold=credit',
  purchase_orders_to_submit: '/purchase-orders?status=draft',
  products_to_buy: '/stock?level=low',
  purchase_orders_to_receive: '/purchase-orders?status=approved',
  receipts_to_post: '/receipts?status=draft',
  sales_orders_to_confirm: '/sales-orders?status=draft',
  sales_orders_to_deliver: '/sales-orders?status=confirmed',
  deliveries_to_post: '/deliveries?status=draft',
  customers_to_remind: '/receivables?age=overdue',
}

const { t, n } = useI18n()
const { workItems, isPending, error, reload } = useWorkItems()
const waiting = computed(() => workItems.value?.filter(({ count }) => count > 0) ?? [])
</script>

<template>
  <section class="rounded-lg border bg-card" aria-labelledby="work-title">
    <h2 id="work-title" class="border-b bg-muted/50 px-4 py-3 font-semibold">{{ t('dashboard.work') }}</h2>
    <QueryState :is-loading="isPending" :error="error" @retry="reload">
      <p v-if="waiting.length === 0" class="flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground">
        <CircleCheck aria-hidden="true" class="size-4 text-success" />
        {{ t('dashboard.noWork') }}
      </p>
      <ul v-else class="divide-y">
        <li v-for="{ kind, count } in waiting" :key="kind">
          <RouterLink
            :to="LISTS[kind]"
            class="flex min-h-11 items-center gap-3 px-4 py-2 text-sm outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            <span class="flex-1">{{ t(`dashboard.workKinds.${kind}`) }}</span>
            <span class="font-semibold tabular-nums">{{ n(count) }}</span>
            <ChevronRight aria-hidden="true" class="size-4 text-muted-foreground" />
          </RouterLink>
        </li>
      </ul>
    </QueryState>
  </section>
</template>
