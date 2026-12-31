<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import DashboardFigures from '@/features/dashboard/components/dashboard-figures.vue'
import RevenuePanel from '@/features/dashboard/components/revenue-panel.vue'
import TopProducts from '@/features/dashboard/components/top-products.vue'
import { useDashboard } from '@/features/dashboard/composables/use-dashboard'
import { usePeriod } from '@/features/dashboard/composables/use-period'
import { PERIOD_NAMES } from '@/features/dashboard/schemas/period-schema'
import QueryState from '@/shared/components/query-state.vue'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

const { t } = useI18n()
const { formatDate } = useLocalDate()
const { name, range, change } = usePeriod()
const { dashboard, isPending, isFetching, error, reload } = useDashboard(range)
</script>

<template>
  <div class="flex flex-wrap items-center gap-3">
    <Select :model-value="name" @update:model-value="change(String($event))">
      <SelectTrigger class="w-44 bg-card" :aria-label="t('dashboard.period')"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem v-for="period in PERIOD_NAMES" :key="period" :value="period">
          {{ t(`dashboard.periods.${period}`) }}
        </SelectItem>
      </SelectContent>
    </Select>
    <p class="text-sm text-muted-foreground tabular-nums">
      {{ t('dashboard.range', { from: formatDate(range.from), to: formatDate(range.to) }) }}
    </p>
  </div>
  <QueryState :is-loading="isPending" :error="dashboard ? undefined : error" @retry="reload">
    <div
      v-if="dashboard"
      class="grid gap-4 transition-opacity"
      :class="isFetching && 'opacity-60'"
      :aria-busy="isFetching"
    >
      <DashboardFigures :dashboard="dashboard" :range="range" />
      <div class="grid items-start gap-4 xl:grid-cols-[2fr_1fr]">
        <RevenuePanel :days="dashboard.days" />
        <TopProducts :products="dashboard.top_products" />
      </div>
    </div>
  </QueryState>
</template>
