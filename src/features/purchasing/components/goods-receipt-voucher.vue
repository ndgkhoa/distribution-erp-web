<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { GoodsReceipt } from '@/shared/api/generated/types.gen'
import PrintLine from '@/shared/components/print-line.vue'
import PrintStockVoucher from '@/shared/components/print-stock-voucher.vue'
import type { Company } from '@/shared/composables/use-company'

const props = defineProps<{ receipt: GoodsReceipt; company: Company }>()

const { t } = useI18n()
const warning = computed(() => {
  const { status } = props.receipt
  return status === 'posted' ? undefined : t(`prints.receipt.notValid.${status}`)
})
const source = computed(() => {
  const { delivery_note, order, supplier } = props.receipt
  return delivery_note
    ? t('prints.receipt.byDeliveryNote', { number: delivery_note, supplier: supplier.name })
    : t('prints.receipt.byOrder', { number: order.name, supplier: supplier.name })
})
const lines = computed(() =>
  props.receipt.lines.map(({ product, accepted, rejected, value }) => ({
    product,
    requested: accepted + rejected,
    quantity: accepted,
    value,
  })),
)
const signers = computed(() => [
  { title: t('prints.receipt.preparedBy'), name: props.receipt.created_by.name },
  { title: t('prints.receipt.deliveredBy') },
  { title: t('prints.receipt.storekeeper') },
  { title: t('prints.receipt.accountant'), note: t('prints.receipt.accountantNote') },
])
</script>

<template>
  <PrintStockVoucher
    :company="company"
    :department="receipt.warehouse.name"
    :form="t('prints.receipt.form')"
    :title="t('prints.receipt.title')"
    :number="receipt.number"
    :date="receipt.posted_at ?? receipt.created_at"
    :warning="warning"
    :goods-label="t('prints.receipt.goods')"
    :quantity-labels="[t('prints.receipt.documented'), t('prints.receipt.received')]"
    :lines="lines"
    :signers="signers"
  >
    <PrintLine :label="t('prints.receipt.deliverer')" />
    <PrintLine :label="t('prints.receipt.source')" :text="source" />
    <div class="grid grid-cols-2 gap-1">
      <PrintLine :label="t('prints.receipt.warehouse')" :text="receipt.warehouse.name" />
      <PrintLine :label="t('prints.place')" />
    </div>
  </PrintStockVoucher>
</template>
