<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { DocumentHistoryChange, DocumentHistoryEntry } from '@/shared/api/generated/types.gen'
import { useLocalDate } from '@/shared/composables/use-local-date'

defineProps<{ entries: readonly DocumentHistoryEntry[] }>()

const i18n = useI18n()
const { t } = i18n
const { formatDateTime } = useLocalDate()

function describe({ field, from, to }: DocumentHistoryChange): string {
  const empty = t('history.empty')
  const key = `history.fields.${field}`
  const name = i18n.te(key) ? t(key) : field
  return t('history.change', { field: name, from: from ?? empty, to: to ?? empty })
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
            <li v-for="change in entry.changes" :key="change.field">
              {{ describe(change) }}
            </li>
          </ul>
        </details>
      </li>
    </ol>
  </section>
</template>
