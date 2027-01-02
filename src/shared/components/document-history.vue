<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { DocumentHistoryChange, DocumentHistoryEntry } from '@/shared/api/generated/types.gen'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { useMoney } from '@/shared/composables/use-money'

defineProps<{ entries: readonly DocumentHistoryEntry[] }>()

const i18n = useI18n()
const { t, n } = i18n
const { formatMoney } = useMoney()
const { formatDateTime } = useLocalDate()

function formatValue({ field, attribute }: DocumentHistoryChange, value: string | null): string {
  if (value === null) return t('history.empty')
  if (field === 'total' || attribute === 'unit_price' || attribute === 'amount') {
    return formatMoney(Number(value))
  }
  if (attribute === 'discount_percent' || attribute === 'vat_percent') {
    return n(Number(value) / 100, { style: 'percent', maximumFractionDigits: 2 })
  }
  return value
}

function describe(change: DocumentHistoryChange): string {
  const { field, attribute, from, to } = change
  const key = `history.fields.${field}`
  const name = i18n.te(key) ? t(key) : field
  return t('history.change', {
    field: attribute
      ? t('history.attributeOf', { field: name, attribute: t(`history.attributes.${attribute}`) })
      : name,
    from: formatValue(change, from),
    to: formatValue(change, to),
  })
}
</script>

<template>
  <section class="overflow-hidden rounded-lg border bg-card">
    <h2 class="border-b bg-muted/50 px-4 py-3 text-base font-semibold">{{ t('history.title') }}</h2>
    <ol class="divide-y text-sm">
      <li v-for="entry in entries" :key="entry.id" class="grid gap-1 px-4 py-3">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p>
            <span class="font-medium">{{ t(`history.actions.${entry.action}`) }}</span>
            <span class="text-muted-foreground"> · {{ entry.actor.name }}</span>
          </p>
          <time :datetime="entry.at" class="text-muted-foreground tabular-nums">
            {{ formatDateTime(entry.at) }}
          </time>
        </div>
        <p v-if="entry.reason" class="wrap-anywhere">{{ t('reason') }}: {{ entry.reason }}</p>
        <details v-if="entry.changes.length > 0">
          <summary
            class="w-fit cursor-pointer rounded-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {{ t('history.changeCount', { count: entry.changes.length }) }}
          </summary>
          <ul class="mt-2 grid gap-1 tabular-nums sm:grid-cols-2 lg:grid-cols-4">
            <li v-for="change in entry.changes" :key="`${change.field}/${change.attribute}`">
              {{ describe(change) }}
            </li>
          </ul>
        </details>
      </li>
    </ol>
  </section>
</template>
