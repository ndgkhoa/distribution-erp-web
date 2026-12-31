<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { PurchaseOrder } from '@/shared/api/generated/types.gen'
import PrintLine from '@/shared/components/print-line.vue'
import PrintSignatures from '@/shared/components/print-signatures.vue'
import type { Company } from '@/shared/composables/use-company'
import { formatPrintNumber, toDayParts } from '@/shared/lib/print-format'
import { toAmountInWords } from '#kernel/amount-in-words.ts'

const props = defineProps<{ order: PurchaseOrder; company: Company }>()

const { t } = useI18n()
const day = computed(() => toDayParts(props.order.ordered_on))
const expected = computed(() => {
  const { expected_on } = props.order
  return expected_on && t('prints.shortDay', { ...toDayParts(expected_on) })
})
const warning = computed(() => {
  const { status } = props.order
  const isValid = status === 'approved' || status === 'completed' || status === 'closed'
  return isValid ? undefined : t(`prints.order.notValid.${status}`)
})
const signers = computed(() => [
  { title: t('prints.order.preparedBy'), name: props.order.created_by.name },
  { title: t('prints.order.approvedBy') },
  { title: t('prints.order.confirmedBy') },
])
</script>

<template>
  <header>
    <p class="text-base font-semibold">{{ company.name }}</p>
    <p>{{ t('prints.taxCode', { code: company.taxCode }) }}</p>
    <p>{{ t('prints.address', { address: company.address }) }}</p>
  </header>
  <div class="mt-6 text-center">
    <h1 class="text-xl font-bold">{{ t('prints.order.title') }}</h1>
    <p class="italic">{{ t('prints.day', { ...day }) }}</p>
    <p>{{ t('prints.number', { number: order.number }) }}</p>
    <p v-if="warning" class="font-bold uppercase">{{ warning }}</p>
  </div>
  <div class="mt-4 grid gap-1">
    <PrintLine :label="t('prints.order.supplier')" :text="order.supplier.name" />
    <div class="grid grid-cols-2 gap-1">
      <PrintLine :label="t('prints.order.taxCode')" :text="order.supplier_contact.tax_code" />
      <PrintLine :label="t('prints.order.phone')" :text="order.supplier_contact.phone" />
    </div>
    <PrintLine :label="t('prints.order.address')" :text="order.supplier_contact.address" />
    <div class="grid grid-cols-2 gap-1">
      <PrintLine :label="t('prints.order.warehouse')" :text="order.warehouse.name" />
      <PrintLine :label="t('prints.order.expectedOn')" :text="expected" />
    </div>
    <PrintLine v-if="order.note" :label="t('prints.order.note')" :text="order.note" />
  </div>
  <table class="mt-4">
    <thead>
      <tr>
        <th>{{ t('prints.index') }}</th>
        <th>{{ t('prints.order.goods') }}</th>
        <th>{{ t('prints.code') }}</th>
        <th>{{ t('prints.unitOfMeasure') }}</th>
        <th>{{ t('prints.quantity') }}</th>
        <template v-if="order.totals">
          <th>{{ t('prints.price') }}</th>
          <th>{{ t('prints.order.discount') }}</th>
          <th>{{ t('prints.order.vat') }}</th>
          <th>{{ t('prints.amount') }}</th>
        </template>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(line, index) in order.lines" :key="line.product.id">
        <td class="text-center">{{ index + 1 }}</td>
        <td>{{ line.product.name }}</td>
        <td class="whitespace-nowrap">{{ line.product.sku }}</td>
        <td class="text-center">{{ line.unit.name }}</td>
        <td class="text-right">{{ formatPrintNumber(line.quantity) }}</td>
        <template v-if="order.totals">
          <td class="text-right">{{ formatPrintNumber(line.unit_price ?? 0) }}</td>
          <td class="text-right">{{ formatPrintNumber(line.discount_percent ?? 0) }}</td>
          <td class="text-right">{{ formatPrintNumber(line.vat_percent) }}</td>
          <td class="text-right">{{ formatPrintNumber(line.amount ?? 0) }}</td>
        </template>
      </tr>
    </tbody>
    <tbody v-if="order.totals" class="break-inside-avoid">
      <tr>
        <td colspan="8" class="text-right">{{ t('prints.order.net') }}</td>
        <td class="text-right">{{ formatPrintNumber(order.totals.net) }}</td>
      </tr>
      <tr v-for="rate in order.totals.vat_by_rate" :key="rate.percent">
        <td colspan="8" class="text-right">{{ t('prints.order.vatAt', { percent: rate.percent }) }}</td>
        <td class="text-right">{{ formatPrintNumber(rate.vat) }}</td>
      </tr>
      <tr class="font-bold">
        <td colspan="8" class="text-right">{{ t('prints.order.total') }}</td>
        <td class="text-right">{{ formatPrintNumber(order.totals.total) }}</td>
      </tr>
    </tbody>
  </table>
  <PrintLine
    v-if="order.totals"
    class="mt-4"
    :label="t('prints.inWords')"
    :text="toAmountInWords(order.totals.total)"
  />
  <PrintSignatures class="mt-6" :signers="signers" />
</template>
