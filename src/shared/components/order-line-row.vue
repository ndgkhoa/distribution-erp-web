<script setup lang="ts">
import { X } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import NumberCell from '@/shared/components/number-cell.vue'
import { useMoney } from '@/shared/composables/use-money'
import type { OrderFormLine } from '@/shared/lib/order-line'
import { amountOf, baseQuantityOf, changeUnit } from '@/shared/lib/order-line'
import { Button } from '@/shared/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { TableCell, TableRow } from '@/shared/ui/table'

const props = defineProps<{
  invalidFields: ReadonlySet<string>
  error?: string | undefined
  hasFixedPrice?: boolean
  available?: number | undefined
}>()
const line = defineModel<OrderFormLine>({ required: true })
defineEmits<{ remove: [] }>()

const { t, n } = useI18n()
const { formatMoney } = useMoney()
const isShort = computed(() => props.available !== undefined && baseQuantityOf(line.value) > props.available)
const amount = computed(() => amountOf(line.value))
const message = computed(
  () => props.error ?? (props.invalidFields.size > 0 ? t('validation.invalid') : undefined),
)

function change(changes: Partial<OrderFormLine>): void {
  line.value = { ...line.value, ...changes }
}

function labelOf(field: string): string {
  return t('orders.fieldOf', { field, name: line.value.name })
}
</script>

<template>
  <TableRow>
    <TableCell class="px-4 py-2">
      <span class="grid min-w-44 whitespace-normal">
        <span class="font-medium">{{ line.name }}</span>
        <span class="text-xs text-muted-foreground">{{ line.sku }}</span>
        <span
          v-if="available !== undefined"
          class="text-xs"
          :class="isShort ? 'text-destructive' : 'text-muted-foreground'"
        >
          {{ t('orders.available', { quantity: n(available), unit: line.units[0]?.name }) }}
        </span>
        <span v-if="message" role="alert" class="text-xs text-destructive">{{ message }}</span>
      </span>
    </TableCell>
    <TableCell class="px-2 py-2">
      <Select :model-value="line.unit_id" @update:model-value="line = changeUnit(line, String($event))">
        <SelectTrigger class="w-34" :aria-label="labelOf(t('orders.unit'))"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="unit in line.units" :key="unit.id" :value="unit.id">
            {{ unit.factor > 1 ? t('orders.unitOf', { unit: unit.name, factor: unit.factor }) : unit.name }}
          </SelectItem>
        </SelectContent>
      </Select>
    </TableCell>
    <TableCell class="px-2 py-2">
      <NumberCell
        class="w-24"
        :model-value="line.quantity"
        :label="labelOf(t('orders.quantity'))"
        :is-invalid="invalidFields.has('quantity')"
        @update:model-value="change({ quantity: $event })"
      />
    </TableCell>
    <TableCell class="px-2 py-2">
      <span v-if="hasFixedPrice" class="block text-right tabular-nums">
        {{ formatMoney(Number(line.unit_price)) }}
      </span>
      <NumberCell
        v-else
        class="w-28"
        :model-value="line.unit_price"
        :label="labelOf(t('orders.unitPrice'))"
        :is-invalid="invalidFields.has('unit_price')"
        @update:model-value="change({ unit_price: $event })"
      />
    </TableCell>
    <TableCell class="px-2 py-2">
      <NumberCell
        class="w-20"
        is-decimal
        :model-value="line.discount"
        :label="labelOf(t('orders.discount'))"
        :is-invalid="invalidFields.has('discount')"
        @update:model-value="change({ discount: $event })"
      />
    </TableCell>
    <TableCell class="px-2 text-right tabular-nums">{{
      t('orders.percent', { percent: line.vat_percent })
    }}</TableCell>
    <TableCell class="px-2 text-right font-medium tabular-nums">
      {{ amount === undefined ? '' : formatMoney(amount) }}
    </TableCell>
    <TableCell class="px-2 py-2">
      <Button
        variant="ghost"
        size="icon"
        type="button"
        :aria-label="t('orders.removeLine', { name: line.name })"
        @click="$emit('remove')"
      >
        <X aria-hidden="true" />
      </Button>
    </TableCell>
  </TableRow>
</template>
