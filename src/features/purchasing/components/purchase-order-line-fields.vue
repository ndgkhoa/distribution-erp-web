<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'

import OrderTotals from '@/features/purchasing/components/order-totals.vue'
import PurchaseOrderLineRow from '@/features/purchasing/components/purchase-order-line-row.vue'
import { useProductOptions, useVatRates } from '@/features/purchasing/composables/use-order-choices'
import type { PurchaseOrderFormLine } from '@/features/purchasing/schemas/purchase-order-form-schema'
import { toNewLine, totalsOf, vatPercentOn } from '@/features/purchasing/schemas/purchase-order-form-schema'
import type { Product } from '@/shared/api/generated/types.gen'
import FieldError from '@/shared/components/field-error.vue'
import SearchPicker from '@/shared/components/search-picker.vue'
import { useMoney } from '@/shared/composables/use-money'
import { Table, TableBody, TableCaption, TableHead, TableHeader, TableRow } from '@/shared/ui/table'

const props = defineProps<{
  orderedOn: string
  invalidFields: ReadonlyMap<number, ReadonlySet<string>>
  lineErrors: ReadonlyMap<number, string>
  error?: string | undefined
}>()
const lines = defineModel<PurchaseOrderFormLine[]>({ required: true })

const NO_FIELDS: ReadonlySet<string> = new Set()

const { t } = useI18n()
const { formatMoney } = useMoney()
const titleId = useId()
const searchText = ref('')
const products = useProductOptions(searchText)
const vatCategories = useVatRates()
const options = computed(() =>
  vatCategories.value
    ? products.value.filter(({ id }) => !lines.value.some(({ product_id }) => product_id === id))
    : [],
)
const totals = computed(() => {
  const { net, vat, total, vatByRate } = totalsOf(lines.value)
  return {
    net: net.amount,
    vat: vat.amount,
    total: total.amount,
    vat_by_rate: vatByRate.map((rate) => ({
      percent: rate.percent,
      base: rate.base.amount,
      vat: rate.vat.amount,
    })),
  }
})

function pick(product: Product): void {
  const percent = vatPercentOn(vatCategories.value ?? [], product.vat_category.id, props.orderedOn)
  lines.value = [...lines.value, toNewLine(product, percent ?? 0)]
}

function replace(index: number, line: PurchaseOrderFormLine): void {
  lines.value = lines.value.map((current, position) => (position === index ? line : current))
}

function remove(index: number): void {
  lines.value = lines.value.filter((_, position) => position !== index)
}
</script>

<template>
  <section class="overflow-hidden rounded-lg border bg-card" :aria-labelledby="titleId">
    <div class="grid gap-3 p-4 md:p-6">
      <h2 :id="titleId" class="text-base font-semibold">{{ t('orders.goods') }}</h2>
      <SearchPicker
        v-slot="{ option }"
        :label="t('orders.addProduct')"
        :empty-text="t('orders.noProduct')"
        :options="options"
        @search="searchText = $event"
        @pick="pick"
      >
        <span class="grid grow">
          <span class="font-medium">{{ option.name }}</span>
          <span class="text-xs text-muted-foreground">{{ option.sku }}</span>
        </span>
        <span class="text-muted-foreground tabular-nums">
          {{
            t('orders.pricePerUnit', {
              price: formatMoney(option.purchase_price ?? 0),
              unit: option.base_unit.name,
            })
          }}
        </span>
      </SearchPicker>
      <FieldError v-if="error" :message="error" />
    </div>
    <template v-if="lines.length > 0">
      <Table class="border-t">
        <TableCaption class="sr-only">{{ t('orders.goods') }}</TableCaption>
        <TableHeader class="bg-muted/50">
          <TableRow class="hover:bg-transparent">
            <TableHead class="px-4">{{ t('orders.product') }}</TableHead>
            <TableHead class="px-2">{{ t('orders.unit') }}</TableHead>
            <TableHead class="px-2 text-right">{{ t('orders.quantity') }}</TableHead>
            <TableHead class="px-2 text-right">{{ t('orders.unitPrice') }}</TableHead>
            <TableHead class="px-2 text-right">{{ t('orders.discount') }}</TableHead>
            <TableHead class="px-2 text-right">{{ t('orders.vat') }}</TableHead>
            <TableHead class="px-2 text-right">{{ t('orders.amount') }}</TableHead>
            <TableHead class="w-0 px-2">
              <span class="sr-only">{{ t('list.actions') }}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <PurchaseOrderLineRow
            v-for="(line, index) in lines"
            :key="line.product_id"
            :model-value="line"
            :invalid-fields="invalidFields.get(index) ?? NO_FIELDS"
            :error="lineErrors.get(index)"
            @update:model-value="replace(index, $event)"
            @remove="remove(index)"
          />
        </TableBody>
      </Table>
      <div class="border-t p-4"><OrderTotals :totals="totals" /></div>
    </template>
  </section>
</template>
