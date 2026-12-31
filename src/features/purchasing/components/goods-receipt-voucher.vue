<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { GoodsReceipt } from '@/shared/api/generated/types.gen'
import PrintLine from '@/shared/components/print-line.vue'
import PrintSignatures from '@/shared/components/print-signatures.vue'
import type { Company } from '@/shared/composables/use-company'
import { formatPrintNumber, toDayParts } from '@/shared/lib/print-format'
import { toAmountInWords } from '#kernel/amount-in-words.ts'

const props = defineProps<{ receipt: GoodsReceipt; company: Company }>()

const { t } = useI18n()
const day = computed(() => toDayParts(props.receipt.posted_at ?? props.receipt.created_at))
const source = computed(() => {
  const { delivery_note, order, supplier } = props.receipt
  return delivery_note
    ? t('prints.receipt.byDeliveryNote', { number: delivery_note, supplier: supplier.name })
    : t('prints.receipt.byOrder', { number: order.name, supplier: supplier.name })
})
const lines = computed(() =>
  props.receipt.lines.map(({ product, accepted, rejected, value }) => ({
    product,
    delivered: formatPrintNumber(accepted + rejected),
    accepted: formatPrintNumber(accepted),
    price: value === undefined || accepted === 0 ? '' : formatPrintNumber(value / accepted),
    amount: value === undefined ? '' : formatPrintNumber(value),
  })),
)
const total = computed(() => {
  const values = props.receipt.lines.flatMap(({ value }) => (value === undefined ? [] : [value]))
  return values.length > 0 ? values.reduce((sum, value) => sum + value, 0) : undefined
})
const signers = computed(() => [
  { title: t('prints.receipt.preparedBy'), name: props.receipt.created_by.name },
  { title: t('prints.receipt.deliveredBy') },
  { title: t('prints.receipt.storekeeper') },
  { title: t('prints.receipt.accountant'), note: t('prints.receipt.accountantNote') },
])
</script>

<template>
  <header class="flex justify-between gap-6">
    <div>
      <p class="font-semibold">{{ t('prints.unit', { name: company.name }) }}</p>
      <p>{{ t('prints.department', { name: receipt.warehouse.name }) }}</p>
    </div>
    <div class="w-72 shrink-0 text-center">
      <p class="font-semibold">{{ t('prints.receipt.form') }}</p>
      <p class="italic">{{ t('prints.circular') }}</p>
    </div>
  </header>
  <div class="mt-6 grid grid-cols-[1fr_2fr_1fr]">
    <div class="col-start-2 text-center">
      <h1 class="text-xl font-bold">{{ t('prints.receipt.title') }}</h1>
      <p class="italic">{{ t('prints.day', { ...day }) }}</p>
      <p v-if="receipt.status !== 'posted'" class="font-bold uppercase">
        {{ t(`prints.receipt.notValid.${receipt.status}`) }}
      </p>
    </div>
    <div>
      <p>{{ t('prints.number', { number: receipt.number }) }}</p>
      <PrintLine :label="t('prints.debit')" />
      <PrintLine :label="t('prints.credit')" />
    </div>
  </div>
  <div class="mt-4 grid gap-1">
    <PrintLine :label="t('prints.receipt.deliverer')" />
    <PrintLine :label="t('prints.receipt.source')" :text="source" />
    <div class="grid grid-cols-2 gap-1">
      <PrintLine :label="t('prints.receipt.warehouse')" :text="receipt.warehouse.name" />
      <PrintLine :label="t('prints.place')" />
    </div>
  </div>
  <table class="mt-4">
    <thead>
      <tr>
        <th rowspan="2">{{ t('prints.index') }}</th>
        <th rowspan="2">{{ t('prints.goods') }}</th>
        <th rowspan="2">{{ t('prints.code') }}</th>
        <th rowspan="2">{{ t('prints.unitOfMeasure') }}</th>
        <th colspan="2">{{ t('prints.quantity') }}</th>
        <th rowspan="2">{{ t('prints.price') }}</th>
        <th rowspan="2">{{ t('prints.amount') }}</th>
      </tr>
      <tr>
        <th>{{ t('prints.receipt.documented') }}</th>
        <th>{{ t('prints.receipt.received') }}</th>
      </tr>
      <tr>
        <td v-for="mark in ['A', 'B', 'C', 'D', '1', '2', '3', '4']" :key="mark" class="text-center">
          {{ mark }}
        </td>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(line, index) in lines" :key="line.product.id">
        <td class="text-center">{{ index + 1 }}</td>
        <td>{{ line.product.name }}</td>
        <td class="whitespace-nowrap">{{ line.product.sku }}</td>
        <td class="text-center">{{ line.product.unit }}</td>
        <td class="text-right">{{ line.delivered }}</td>
        <td class="text-right">{{ line.accepted }}</td>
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
