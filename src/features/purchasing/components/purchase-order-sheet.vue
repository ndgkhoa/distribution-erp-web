<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { PurchaseOrder } from '@/shared/api/generated/types.gen'
import PrintLine from '@/shared/components/print-line.vue'
import PrintOrderLines from '@/shared/components/print-order-lines.vue'
import PrintSignatures from '@/shared/components/print-signatures.vue'
import type { Company } from '@/shared/composables/use-company'
import { toDayParts } from '@/shared/lib/print-format'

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
  <PrintOrderLines :lines="order.lines" :totals="order.totals" />
  <PrintSignatures class="mt-6" :signers="signers" />
</template>
