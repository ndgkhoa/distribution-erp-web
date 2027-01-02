<script setup lang="ts">
import { useMutationObserver } from '@vueuse/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { use } from 'echarts/core'
import { SVGRenderer } from 'echarts/renderers'
import { computed, shallowRef } from 'vue'
import VChart from 'vue-echarts'
import { useI18n } from 'vue-i18n'

import type { DailyFigures } from '@/shared/api/generated/types.gen'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { useMoney } from '@/shared/composables/use-money'

interface DayPoint {
  readonly dataIndex: number
}

interface ChartColors {
  readonly bar: string
  readonly text: string
  readonly line: string
  readonly surface: string
  readonly strongText: string
}

const props = defineProps<{ days: readonly DailyFigures[]; label: string }>()

const INIT_OPTIONS = { renderer: 'svg' } as const
const FONT = getComputedStyle(document.body).fontFamily
const LAST_LETTERS_OF_DAY = -5

const { t, n } = useI18n()
const { formatDate } = useLocalDate()
const { formatMoney } = useMoney()
const colors = shallowRef(readColors())
const option = computed(() => ({
  textStyle: { fontFamily: FONT },
  grid: { top: 12, right: 4, bottom: 4, left: 4, outerBoundsMode: 'same' as const },
  tooltip: {
    trigger: 'axis' as const,
    axisPointer: { type: 'shadow' as const },
    backgroundColor: colors.value.surface,
    borderColor: colors.value.line,
    textStyle: { color: colors.value.strongText, fontSize: 13 },
    formatter: describeDay,
  },
  xAxis: {
    type: 'category' as const,
    data: props.days.map(({ date }) => toShortDay(date)),
    axisTick: { show: false },
    axisLine: { onZero: false, lineStyle: { color: colors.value.line } },
    axisLabel: { color: colors.value.text, hideOverlap: true },
  },
  yAxis: {
    type: 'value' as const,
    splitNumber: 4,
    splitLine: { lineStyle: { color: colors.value.line } },
    axisLabel: {
      color: colors.value.text,
      formatter: (amount: number) => n(amount, { notation: 'compact' }),
    },
  },
  series: [
    {
      type: 'bar' as const,
      data: props.days.map(({ revenue }) => ({
        value: revenue,
        itemStyle: { borderRadius: revenue < 0 ? [0, 0, 4, 4] : [4, 4, 0, 0] },
      })),
      barMaxWidth: 24,
      itemStyle: { color: colors.value.bar },
    },
  ],
}))

function readColors(): ChartColors {
  const style = getComputedStyle(document.documentElement)
  return {
    bar: style.getPropertyValue('--chart-1'),
    text: style.getPropertyValue('--muted-foreground'),
    line: style.getPropertyValue('--border'),
    surface: style.getPropertyValue('--popover'),
    strongText: style.getPropertyValue('--popover-foreground'),
  }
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

useMutationObserver(
  document.documentElement,
  () => {
    colors.value = readColors()
  },
  { attributeFilter: ['class'] },
)

use([SVGRenderer, BarChart, GridComponent, TooltipComponent])
</script>

<template>
  <div role="img" :aria-label="label">
    <VChart class="h-72 w-full" :init-options="INIT_OPTIONS" :option="option" autoresize />
  </div>
</template>
