<script setup lang="ts">
import { TrendingDown, TrendingUp } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

const props = defineProps<{
  label: string
  figure: string
  to: string
  detail?: string
  change?: number | undefined
}>()

const { t, n } = useI18n()
const isUp = computed(() => (props.change ?? 0) >= 0)
const changeText = computed(() =>
  props.change === undefined
    ? undefined
    : t('dashboard.change', {
        percent: n(props.change, { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' }),
      }),
)
</script>

<template>
  <RouterLink
    :to="to"
    class="grid content-start gap-1 rounded-lg border bg-card p-4 outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    <span class="text-sm text-muted-foreground">{{ label }}</span>
    <span class="text-2xl font-semibold">{{ figure }}</span>
    <span v-if="changeText" class="flex items-center gap-1 text-sm">
      <component
        :is="isUp ? TrendingUp : TrendingDown"
        aria-hidden="true"
        class="size-4"
        :class="isUp ? 'text-success' : 'text-destructive'"
      />
      {{ changeText }}
    </span>
    <span v-if="detail" class="text-sm text-muted-foreground">{{ detail }}</span>
  </RouterLink>
</template>
