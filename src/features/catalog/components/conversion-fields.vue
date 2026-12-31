<script setup lang="ts">
import { Plus, X } from '@lucide/vue'
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'

import type { ProductFormValues } from '@/features/catalog/schemas/product-form-schema'
import FieldError from '@/shared/components/field-error.vue'
import NumberField from '@/shared/components/number-field.vue'
import SelectField from '@/shared/components/select-field.vue'
import { Button } from '@/shared/ui/button'

type Conversion = ProductFormValues['conversions'][number]

defineProps<{
  units: readonly { readonly value: string; readonly label: string }[]
  baseUnitName: string
  error?: string | undefined
}>()
const conversions = defineModel<Conversion[]>({ required: true })

const MAX_CONVERSIONS = 5

const { t } = useI18n()
const errorId = useId()

function add(): void {
  conversions.value = [...conversions.value, { unit_id: '', factor: Number.NaN }]
}

function change(index: number, changes: Partial<Conversion>): void {
  conversions.value = conversions.value.map((conversion, position) =>
    position === index ? { ...conversion, ...changes } : conversion,
  )
}

function remove(index: number): void {
  conversions.value = conversions.value.filter((_, position) => position !== index)
}
</script>

<template>
  <fieldset class="grid gap-3" :aria-describedby="error && errorId">
    <legend class="mb-2 text-sm font-medium">{{ t('products.conversions') }}</legend>
    <p class="text-sm text-muted-foreground">{{ t('products.conversionsHint') }}</p>
    <div v-for="(conversion, index) in conversions" :key="index" class="grid grid-cols-[1fr_1fr_auto] gap-3">
      <SelectField
        :model-value="conversion.unit_id"
        :label="t('products.largerUnit')"
        :options="units"
        @update:model-value="change(index, { unit_id: $event })"
      />
      <NumberField
        :model-value="conversion.factor"
        :label="t('products.factor')"
        :suffix="baseUnitName"
        @update:model-value="change(index, { factor: $event })"
      />
      <Button
        variant="ghost"
        size="icon"
        type="button"
        class="mt-6"
        :aria-label="t('products.removeConversion', { position: index + 1 })"
        @click="remove(index)"
      >
        <X aria-hidden="true" />
      </Button>
    </div>
    <FieldError v-if="error" :id="errorId" :message="error" />
    <Button
      v-if="conversions.length < MAX_CONVERSIONS"
      variant="outline"
      size="sm"
      type="button"
      class="justify-self-start"
      @click="add"
    >
      <Plus aria-hidden="true" />
      {{ t('products.addConversion') }}
    </Button>
  </fieldset>
</template>
