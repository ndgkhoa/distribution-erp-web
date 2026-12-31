<script setup lang="ts">
import { ChartColumn, Table2 } from '@lucide/vue'
import { computed, defineAsyncComponent, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import type { DailyFigures } from '@/shared/api/generated/types.gen'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { useMoney } from '@/shared/composables/use-money'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

const props = defineProps<{ days: readonly DailyFigures[] }>()

const revenueChart = defineAsyncComponent({
  loader: () => import('@/features/dashboard/components/revenue-chart.vue'),
  loadingComponent: Skeleton,
  delay: 0,
})

const { t } = useI18n()
const { formatDate } = useLocalDate()
const { formatMoney } = useMoney()
const isTable = ref(false)
const bestDay = computed(() =>
  props.days.reduce<DailyFigures | undefined>(
    (best, day) => (day.revenue > (best?.revenue ?? 0) ? day : best),
    undefined,
  ),
)
const summary = computed(() =>
  bestDay.value
    ? t('dashboard.bestDay', {
        date: formatDate(bestDay.value.date),
        amount: formatMoney(bestDay.value.revenue),
      })
    : t('dashboard.noSales'),
)
</script>

<template>
  <section class="min-w-0 rounded-lg border bg-card" aria-labelledby="revenue-title">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1 border-b px-4 py-2">
      <div class="min-w-0 flex-1 basis-56">
        <h2 id="revenue-title" class="font-semibold">{{ t('dashboard.revenueByDay') }}</h2>
        <p class="text-sm text-muted-foreground">{{ summary }}</p>
      </div>
      <Button variant="ghost" size="sm" type="button" @click="isTable = !isTable">
        <component :is="isTable ? ChartColumn : Table2" aria-hidden="true" />
        {{ isTable ? t('dashboard.showChart') : t('dashboard.showTable') }}
      </Button>
    </div>
    <div v-if="isTable" class="h-80 overflow-y-auto" tabindex="0" :aria-label="t('dashboard.revenueByDay')">
      <Table>
        <TableCaption class="sr-only">{{ t('dashboard.revenueByDay') }}</TableCaption>
        <TableHeader>
          <TableRow class="hover:bg-transparent">
            <TableHead class="px-4">{{ t('dashboard.day') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('dashboard.revenue') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('dashboard.grossProfit') }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody class="tabular-nums">
          <TableRow v-for="day in days" :key="day.date">
            <TableCell class="px-4">{{ formatDate(day.date) }}</TableCell>
            <TableCell class="px-4 text-right">{{ formatMoney(day.revenue) }}</TableCell>
            <TableCell class="px-4 text-right">{{ formatMoney(day.gross_profit) }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
    <div v-else class="h-80 p-4">
      <component
        :is="revenueChart"
        class="size-full"
        :days="days"
        :label="`${t('dashboard.revenueByDay')}. ${summary}`"
      />
    </div>
  </section>
</template>
