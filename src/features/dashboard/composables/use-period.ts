import type { ComputedRef } from 'vue'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { PeriodName } from '@/features/dashboard/schemas/period-schema'
import { toDateRange, zPeriodName } from '@/features/dashboard/schemas/period-schema'
import { toLocalDate } from '#kernel/local-date.ts'

interface DashboardPeriod {
  readonly name: ComputedRef<PeriodName>
  readonly range: ComputedRef<{ readonly from: string; readonly to: string }>
  readonly change: (name: string) => Promise<void>
}

export function usePeriod(): DashboardPeriod {
  const route = useRoute()
  const router = useRouter()
  const name = computed(() => zPeriodName.parse(route.query.period))
  const range = computed(() => toDateRange(name.value, toLocalDate(new Date())))

  async function change(period: string): Promise<void> {
    await router.push({ query: { period } })
  }

  return { name, range, change }
}
