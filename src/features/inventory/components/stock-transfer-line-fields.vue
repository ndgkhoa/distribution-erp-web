<script setup lang="ts">
import { X } from '@lucide/vue'
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'

import { useStockList } from '@/features/inventory/composables/use-stock-list'
import type { StockTransferFormLine } from '@/features/inventory/schemas/stock-transfer-form-schema'
import { addLine, isOverAvailable } from '@/features/inventory/schemas/stock-transfer-form-schema'
import type { StockLine } from '@/shared/api/generated/types.gen'
import FieldError from '@/shared/components/field-error.vue'
import ProductLink from '@/shared/components/product-link.vue'
import SearchPicker from '@/shared/components/search-picker.vue'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

const props = defineProps<{
  warehouseId: string
  invalidFields: ReadonlyMap<number, ReadonlySet<string>>
  lineErrors: ReadonlyMap<number, string>
  error?: string | undefined
}>()
const lines = defineModel<StockTransferFormLine[]>({ required: true })

const OPTION_COUNT = 20

const { t, n } = useI18n()
const titleId = useId()
const errorId = useId()
const searchText = ref('')
const { stockPage } = useStockList(() => ({
  q: searchText.value,
  warehouse_id: props.warehouseId,
  page_size: OPTION_COUNT,
}))
const options = computed(() =>
  (stockPage.value?.items ?? []).filter(
    ({ product, warehouse, available }) =>
      warehouse.id === props.warehouseId &&
      available > 0 &&
      !lines.value.some((line) => line.product.id === product.id),
  ),
)

function pick({ product, available }: StockLine): void {
  lines.value = addLine(lines.value, product, available)
}

function changeQuantity(index: number, quantity: string): void {
  lines.value = lines.value.map((line, position) => (position === index ? { ...line, quantity } : line))
}

function remove(index: number): void {
  lines.value = lines.value.filter((_, position) => position !== index)
}
</script>

<template>
  <section
    class="overflow-hidden rounded-lg border bg-card"
    :aria-labelledby="titleId"
    :aria-describedby="error && errorId"
  >
    <div class="grid gap-3 p-4 md:p-6">
      <h2 :id="titleId" class="text-base font-semibold">{{ t('transfers.goods') }}</h2>
      <SearchPicker
        v-slot="{ option }"
        :label="t('transfers.addProduct')"
        :empty-text="t('transfers.noProduct')"
        :options="options"
        @search="searchText = $event"
        @pick="pick"
      >
        <span class="grid grow">
          <span class="font-medium">{{ option.product.name }}</span>
          <span class="text-xs text-muted-foreground">{{ option.product.sku }}</span>
        </span>
        <span class="text-muted-foreground tabular-nums">
          {{ t('transfers.availableQuantity', { quantity: n(option.available), unit: option.product.unit }) }}
        </span>
      </SearchPicker>
      <FieldError v-if="error" :id="errorId" :message="error" />
    </div>
    <Table v-if="lines.length > 0" class="border-t">
      <TableCaption class="sr-only">{{ t('transfers.goods') }}</TableCaption>
      <TableHeader class="bg-muted/50">
        <TableRow class="hover:bg-transparent">
          <TableHead class="px-4">{{ t('stock.product') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('transfers.available') }}</TableHead>
          <TableHead class="px-4 text-right">{{ t('transfers.quantity') }}</TableHead>
          <TableHead class="w-0 px-4">
            <span class="sr-only">{{ t('list.actions') }}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="(line, index) in lines" :key="line.product.id">
          <TableCell class="px-4 py-1">
            <ProductLink :product="line.product" />
            <p v-if="lineErrors.has(index)" role="alert" class="text-xs text-destructive">
              {{ lineErrors.get(index) }}
            </p>
          </TableCell>
          <TableCell class="px-4 text-right tabular-nums">{{ n(line.available) }}</TableCell>
          <TableCell class="px-4 py-1.5">
            <div class="grid justify-items-end gap-1">
              <Input
                class="w-28 text-right tabular-nums"
                inputmode="numeric"
                autocomplete="off"
                :model-value="line.quantity"
                :aria-label="t('transfers.quantityOf', { name: line.product.name })"
                :aria-invalid="invalidFields.has(index) || isOverAvailable(line)"
                @update:model-value="changeQuantity(index, String($event))"
              />
              <span v-if="isOverAvailable(line)" class="text-xs text-destructive">
                {{ t('transfers.overAvailable') }}
              </span>
              <span v-else-if="invalidFields.has(index)" class="text-xs text-destructive">
                {{ t('validation.invalid') }}
              </span>
            </div>
          </TableCell>
          <TableCell class="px-4 py-1">
            <Button
              variant="ghost"
              size="icon"
              type="button"
              :aria-label="t('transfers.removeLine', { name: line.product.name })"
              @click="remove(index)"
            >
              <X aria-hidden="true" />
            </Button>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </section>
</template>
