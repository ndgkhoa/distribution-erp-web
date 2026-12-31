<script setup lang="ts">
import { useCssVar } from '@vueuse/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { use } from 'echarts/core'
import { SVGRenderer } from 'echarts/renderers'
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { useI18n } from 'vue-i18n'

import type { DailyFigures } from '@/shared/api/generated/types.gen'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { useMoney } from '@/shared/composables/use-money'

interface DayPoint {
  readonly dataIndex: number
}

const props = defineProps<{ days: readonly DailyFigures[]; label: string }>()

const INIT_OPTIONS = { renderer: 'svg' } as const
const FONT = getComputedStyle(document.body).fontFamily
const LAST_LETTERS_OF_DAY = -5

const { t, n } = useI18n()
const { formatDate } = useLocalDate()
const { formatMoney } = useMoney()
const barColor = watchColor('--chart-1')
const textColor = watchColor('--muted-foreground')
const lineColor = watchColor('--border')
const surfaceColor = watchColor('--popover')
const strongTextColor = watchColor('--popover-foreground')
const option = computed(() => ({
  textStyle: { fontFamily: FONT },
  grid: { top: 12, right: 4, bottom: 4, left: 4, outerBoundsMode: 'same' as const },
  tooltip: {
    trigger: 'axis' as const,
    axisPointer: { type: 'shadow' as const },
    backgroundColor: surfaceColor.value,
    borderColor: lineColor.value,
    textStyle: { color: strongTextColor.value, fontSize: 13 },
    formatter: describeDay,
  },
  xAxis: {
    type: 'category' as const,
    data: props.days.map(({ date }) => toShortDay(date)),
    axisTick: { show: false },
    axisLine: { lineStyle: { color: lineColor.value } },
    axisLabel: { color: textColor.value, hideOverlap: true },
  },
  yAxis: {
    type: 'value' as const,
    splitNumber: 4,
    splitLine: { lineStyle: { color: lineColor.value } },
    axisLabel: { color: textColor.value, formatter: (amount: number) => n(amount, { notation: 'compact' }) },
  },
  series: [
    {
      type: 'bar' as const,
      data: props.days.map(({ revenue }) => revenue),
      barMaxWidth: 24,
      itemStyle: { color: barColor.value, borderRadius: [4, 4, 0, 0] },
    },
  ],
}))

function watchColor(name: string): ReturnType<typeof useCssVar> {
  return useCssVar(name, document.documentElement, { observe: true })
}

function toShortDay(date: string): string {
  return date.slice(LAST_LETTERS_OF_DAY).split('-').toReversed().join('/')
}

function describeDay(points: DayPoint | readonly DayPoint[]): string {
  const [point] = [points].flat()
  const day = point && props.days[point.dataIndex]
  if (!day) return ''
  return [
    formatDate(day.date),
    `${t('dashboard.revenue')}: <b>${formatMoney(day.revenue)}</b>`,
    `${t('dashboard.grossProfit')}: <b>${formatMoney(day.gross_profit)}</b>`,
  ].join('<br>')
}

use([SVGRenderer, BarChart, GridComponent, TooltipComponent])
</script>

<template>
  <div role="img" :aria-label="label">
    <VChart class="h-72 w-full" :init-options="INIT_OPTIONS" :option="option" autoresize />
  </div>
</template>
