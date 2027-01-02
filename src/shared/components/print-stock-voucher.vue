<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { StockProduct } from '@/shared/api/generated/types.gen'
import PrintLine from '@/shared/components/print-line.vue'
import PrintSignatures from '@/shared/components/print-signatures.vue'
import PrintVoucherHeader from '@/shared/components/print-voucher-header.vue'
import type { Company } from '@/shared/composables/use-company'
import { formatPrintNumber, toDayParts } from '@/shared/lib/print-format'
import { toAmountInWords } from '#kernel/amount-in-words.ts'

interface VoucherLine {
  readonly product: StockProduct
  readonly requested: number
  readonly quantity: number
  readonly value: number | undefined
}

const props = defineProps<{
  company: Company
  department: string
  form: string
  title: string
  number: string
  date: string
  warning?: string | undefined
  goodsLabel: string
  quantityLabels: readonly [string, string]
  lines: readonly VoucherLine[]
  signers: readonly { readonly title: string; readonly note?: string; readonly name?: string }[]
}>()

const { t } = useI18n()
const day = computed(() => toDayParts(props.date))
const printedLines = computed(() =>
  props.lines.map(({ product, requested, quantity, value }) => ({
    product,
    requested: formatPrintNumber(requested),
    quantity: formatPrintNumber(quantity),
    price: value === undefined || quantity === 0 ? '' : formatPrintNumber(value / quantity),
    amount: value === undefined ? '' : formatPrintNumber(value),
  })),
)
const total = computed(() => {
  const values = props.lines.flatMap(({ value }) => (value === undefined ? [] : [value]))
  return values.length > 0 ? values.reduce((sum, value) => sum + value, 0) : undefined
})
</script>

<template>
  <PrintVoucherHeader
    :company="company"
    :place="t('prints.department', { name: department })"
    :form="form"
    :title="title"
    :number="number"
    :date="date"
    :warning="warning"
  />
  <div class="mt-4 grid gap-1">
    <slot />
  </div>
  <table class="mt-4">
    <thead>
      <tr>
        <th rowspan="2">{{ t('prints.index') }}</th>
        <th rowspan="2">{{ goodsLabel }}</th>
        <th rowspan="2">{{ t('prints.code') }}</th>
        <th rowspan="2">{{ t('prints.unitOfMeasure') }}</th>
        <th colspan="2">{{ t('prints.quantity') }}</th>
        <th rowspan="2">{{ t('prints.price') }}</th>
        <th rowspan="2">{{ t('prints.amount') }}</th>
      </tr>
      <tr>
        <th>{{ quantityLabels[0] }}</th>
        <th>{{ quantityLabels[1] }}</th>
      </tr>
      <tr>
        <td v-for="mark in ['A', 'B', 'C', 'D', '1', '2', '3', '4']" :key="mark" class="text-center">
          {{ mark }}
        </td>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(line, index) in printedLines" :key="line.product.id">
        <td class="text-center">{{ index + 1 }}</td>
        <td>{{ line.product.name }}</td>
        <td class="whitespace-nowrap">{{ line.product.sku }}</td>
        <td class="text-center">{{ line.product.unit }}</td>
        <td class="text-right">{{ line.requested }}</td>
        <td class="text-right">{{ line.quantity }}</td>
        <td class="text-right">{{ line.price }}</td>
        <td class="text-right">{{ line.amount }}</td>
      </tr>
      <tr class="font-semibold">
        <td />
        <td class="text-center">{{ t('prints.sum') }}</td>
        <td v-for="column in 5" :key="column" class="text-center">{{ t('prints.noSum') }}</td>
        <td class="text-right">{{ total === undefined ? '' : formatPrintNumber(total) }}</td>
      </tr>
    </tbody>
  </table>
  <div class="mt-4 grid gap-1">
    <PrintLine :label="t('prints.inWords')" :text="total === undefined ? null : toAmountInWords(total)" />
    <PrintLine :label="t('prints.attachments')" />
  </div>
  <p class="mt-4 text-right italic">{{ t('prints.day', { ...day }) }}</p>
  <PrintSignatures class="mt-2" :signers="signers" />
</template>
