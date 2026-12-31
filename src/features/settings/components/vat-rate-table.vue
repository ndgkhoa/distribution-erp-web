<script setup lang="ts">
import { CalendarClock, Trash2 } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import type { VatCategory, VatRate } from '@/shared/api/generated/types.gen'
import RowActions from '@/shared/components/row-actions.vue'
import StatusBadge from '@/shared/components/status-badge.vue'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { DropdownMenuItem } from '@/shared/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

defineProps<{ category: VatCategory }>()

defineEmits<{ changeEnd: [rate: VatRate]; delete: [rate: VatRate] }>()

const TONES = { current: 'success', upcoming: 'info', ended: 'neutral' } as const

const { t } = useI18n()
const { formatDate } = useLocalDate()
</script>

<template>
  <Table>
    <TableCaption class="sr-only">{{ category.name }}</TableCaption>
    <TableHeader>
      <TableRow class="hover:bg-transparent">
        <TableHead class="px-4 text-right">{{ t('settings.vat.percent') }}</TableHead>
        <TableHead class="px-4">{{ t('settings.vat.validFrom') }}</TableHead>
        <TableHead class="px-4">{{ t('settings.vat.validTo') }}</TableHead>
        <TableHead class="px-4">{{ t('settings.status') }}</TableHead>
        <TableHead class="w-0 px-4">
          <span class="sr-only">{{ t('list.actions') }}</span>
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody class="tabular-nums">
      <TableRow v-for="rate in category.rates" :key="rate.id">
        <TableCell class="h-11 w-28 px-4 text-right font-medium">
          {{ t('settings.vat.percentValue', { percent: rate.percent }) }}
        </TableCell>
        <TableCell class="px-4">{{ formatDate(rate.valid_from) }}</TableCell>
        <TableCell class="px-4">
          {{ rate.valid_to ? formatDate(rate.valid_to) : t('settings.vat.noEnd') }}
        </TableCell>
        <TableCell class="px-4">
          <StatusBadge :tone="TONES[rate.status]" :label="t(`settings.vat.statuses.${rate.status}`)" />
        </TableCell>
        <TableCell class="px-4 py-1 text-right">
          <RowActions
            v-if="rate.status !== 'ended'"
            v-slot="{ afterClose }"
            :name="t('settings.vat.rateName', { percent: rate.percent, date: formatDate(rate.valid_from) })"
          >
            <DropdownMenuItem @select="afterClose(() => $emit('changeEnd', rate))">
              <CalendarClock aria-hidden="true" />
              {{ t('settings.vat.changeEnd') }}
            </DropdownMenuItem>
            <DropdownMenuItem
              v-if="rate.status === 'upcoming'"
              variant="destructive"
              @select="afterClose(() => $emit('delete', rate))"
            >
              <Trash2 aria-hidden="true" />
              {{ t('delete') }}
            </DropdownMenuItem>
          </RowActions>
        </TableCell>
      </TableRow>
    </TableBody>
  </Table>
</template>
