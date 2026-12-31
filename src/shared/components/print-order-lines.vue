<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { OrderTotals, StockProduct } from '@/shared/api/generated/types.gen'
import PrintLine from '@/shared/components/print-line.vue'
import { formatPrintNumber } from '@/shared/lib/print-format'
import { toAmountInWords } from '#kernel/amount-in-words.ts'

interface PrintedLine {
  readonly product: StockProduct
  readonly unit: { readonly name: string }
  readonly quantity: number
  readonly unit_price?: number
  readonly discount_percent?: number
  readonly vat_percent: number
  readonly amount?: number
}

defineProps<{ lines: readonly PrintedLine[]; totals: OrderTotals | undefined }>()

const { t } = useI18n()
</script>

<template>
  <table class="mt-4">
    <thead>
      <tr>
        <th>{{ t('prints.index') }}</th>
        <th>{{ t('prints.order.goods') }}</th>
        <th>{{ t('prints.code') }}</th>
        <th>{{ t('prints.unitOfMeasure') }}</th>
        <th>{{ t('prints.quantity') }}</th>
        <template v-if="totals">
          <th>{{ t('prints.price') }}</th>
          <th>{{ t('prints.order.discount') }}</th>
          <th>{{ t('prints.order.vat') }}</th>
          <th>{{ t('prints.amount') }}</th>
        </template>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(line, index) in lines" :key="line.product.id">
        <td class="text-center">{{ index + 1 }}</td>
        <td>{{ line.product.name }}</td>
        <td class="whitespace-nowrap">{{ line.product.sku }}</td>
        <td class="text-center">{{ line.unit.name }}</td>
        <td class="text-right">{{ formatPrintNumber(line.quantity) }}</td>
        <template v-if="totals">
          <td class="text-right">{{ formatPrintNumber(line.unit_price ?? 0) }}</td>
          <td class="text-right">{{ formatPrintNumber(line.discount_percent ?? 0) }}</td>
          <td class="text-right">{{ formatPrintNumber(line.vat_percent) }}</td>
          <td class="text-right">{{ formatPrintNumber(line.amount ?? 0) }}</td>
        </template>
      </tr>
    </tbody>
    <tbody v-if="totals" class="break-inside-avoid">
      <tr>
        <td colspan="8" class="text-right">{{ t('prints.order.net') }}</td>
        <td class="text-right">{{ formatPrintNumber(totals.net) }}</td>
      </tr>
      <tr v-for="rate in totals.vat_by_rate" :key="rate.percent">
        <td colspan="8" class="text-right">{{ t('prints.order.vatAt', { percent: rate.percent }) }}</td>
        <td class="text-right">{{ formatPrintNumber(rate.vat) }}</td>
      </tr>
      <tr class="font-bold">
        <td colspan="8" class="text-right">{{ t('prints.order.total') }}</td>
        <td class="text-right">{{ formatPrintNumber(totals.total) }}</td>
      </tr>
    </tbody>
  </table>
  <PrintLine v-if="totals" class="mt-4" :label="t('prints.inWords')" :text="toAmountInWords(totals.total)" />
</template>
