<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Delivery } from '@/shared/api/generated/types.gen'
import PrintLine from '@/shared/components/print-line.vue'
import PrintStockVoucher from '@/shared/components/print-stock-voucher.vue'
import type { Company } from '@/shared/composables/use-company'

const props = defineProps<{ delivery: Delivery; company: Company }>()

const { t } = useI18n()
const warning = computed(() => {
  const { status } = props.delivery
  return status === 'posted' ? undefined : t(`prints.delivery.notValid.${status}`)
})
const lines = computed(() =>
  props.delivery.lines.map(({ product, requested, quantity, value }) => ({
    product,
    requested,
    quantity,
    value,
  })),
)
const signers = computed(() => [
  { title: t('prints.delivery.preparedBy'), name: props.delivery.created_by.name },
  { title: t('prints.delivery.receivedBy') },
  { title: t('prints.delivery.storekeeper') },
  { title: t('prints.delivery.accountant'), note: t('prints.delivery.accountantNote') },
  { title: t('prints.delivery.director') },
])
</script>

<template>
  <PrintStockVoucher
    :company="company"
    :department="delivery.warehouse.name"
    :form="t('prints.delivery.form')"
    :title="t('prints.delivery.title')"
    :number="delivery.number"
    :date="delivery.posted_at ?? delivery.created_at"
    :warning="warning"
    :goods-label="t('prints.delivery.goods')"
    :quantity-labels="[t('prints.delivery.requested'), t('prints.delivery.issued')]"
    :lines="lines"
    :signers="signers"
  >
    <PrintLine :label="t('prints.delivery.recipient')" :text="delivery.recipient" />
    <PrintLine
      :label="t('prints.delivery.address')"
      :text="`${delivery.customer.name}, ${delivery.delivery_address}`"
    />
    <PrintLine
      :label="t('prints.delivery.reason')"
      :text="t('prints.delivery.byOrder', { number: delivery.order.name })"
    />
    <div class="grid grid-cols-2 gap-1">
      <PrintLine :label="t('prints.delivery.warehouse')" :text="delivery.warehouse.name" />
      <PrintLine :label="t('prints.place')" />
    </div>
  </PrintStockVoucher>
</template>
