<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import ConversionFields from '@/features/catalog/components/conversion-fields.vue'
import ImageField from '@/features/catalog/components/image-field.vue'
import type { ProductChoices } from '@/features/catalog/composables/use-product-choices'
import { toFormValues, toProductRequest, zProductForm } from '@/features/catalog/schemas/product-form-schema'
import type { CreateProductRequest, Product } from '@/shared/api/generated/types.gen'
import FormAlert from '@/shared/components/form-alert.vue'
import FormButtons from '@/shared/components/form-buttons.vue'
import FormSection from '@/shared/components/form-section.vue'
import NumberField from '@/shared/components/number-field.vue'
import SelectField from '@/shared/components/select-field.vue'
import TextField from '@/shared/components/text-field.vue'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { validateForm } from '@/shared/lib/validate-form'

const props = defineProps<{
  product?: Product | undefined
  choices: ProductChoices
  isSaving: boolean
  error: unknown
}>()
const emit = defineEmits<{ save: [request: CreateProductRequest]; cancel: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError, toApiFieldError, hasFieldErrors } = useFieldError()
const form = useForm({
  defaultValues: toFormValues(props.product),
  validators: { onSubmit: validateForm(zProductForm) },
  onSubmit: ({ value }) => {
    emit('save', toProductRequest(value))
  },
})
const { Field } = form
const baseUnitId = form.useSelector(({ values }) => values.base_unit_id)
const keptIds = computed(() => {
  if (!props.product) return []
  const { category, base_unit, conversions } = props.product
  return [category.id, base_unit.id, ...conversions.map(({ unit }) => unit.id)]
})
const categories = computed(() => toOptions(props.choices.categories))
const units = computed(() => toOptions(props.choices.units))
const vatCategories = computed(() =>
  props.choices.vatCategories.map(({ id, name }) => ({ value: id, label: name })),
)
const baseUnitName = computed(
  () => units.value.find(({ value }) => value === baseUnitId.value)?.label.toLocaleLowerCase('vi') ?? '',
)

function toOptions(records: ProductChoices['units']): { value: string; label: string }[] {
  return records
    .filter(({ id, is_active }) => is_active || keptIds.value.includes(id))
    .map(({ id, name }) => ({ value: id, label: name }))
}

function errorOf(name: string, errors: readonly unknown[]): string | undefined {
  return toFieldError(errors) ?? toApiFieldError(props.error, name)
}
</script>

<template>
  <form class="grid grid-cols-1 gap-4" novalidate @submit.prevent="form.handleSubmit()">
    <FormAlert v-if="error && !hasFieldErrors(error)" :message="toMessage(error)" />
    <div class="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <div class="grid grid-cols-1 content-start gap-4 xl:col-span-2">
        <FormSection :title="t('products.sections.identity')">
          <Field v-slot="{ field, state }" name="name">
            <TextField
              class="@lg:col-span-2"
              :model-value="state.value"
              autocomplete="off"
              :label="t('products.name')"
              :error="errorOf('name', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
          <Field v-slot="{ field, state }" name="sku">
            <TextField
              :model-value="state.value"
              autocomplete="off"
              :label="t('products.sku')"
              :hint="t('products.skuHint')"
              :error="errorOf('sku', state.meta.errors)"
              @update:model-value="field.handleChange($event.toUpperCase())"
            />
          </Field>
          <Field v-slot="{ field, state }" name="barcode">
            <TextField
              :model-value="state.value"
              autocomplete="off"
              inputmode="numeric"
              :label="t('products.barcode')"
              :hint="t('products.barcodeHint')"
              :error="errorOf('barcode', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
          <Field v-slot="{ field, state }" name="category_id">
            <SelectField
              :model-value="state.value"
              :label="t('products.category')"
              :options="categories"
              :error="errorOf('category_id', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
        </FormSection>
        <FormSection :title="t('products.sections.units')">
          <Field v-slot="{ field, state }" name="base_unit_id">
            <SelectField
              :model-value="state.value"
              :label="t('products.baseUnit')"
              :options="units"
              :error="errorOf('base_unit_id', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
          <Field v-slot="{ field, state }" name="reorder_point">
            <NumberField
              :model-value="state.value"
              :suffix="baseUnitName"
              :label="t('products.reorderPoint')"
              :hint="t('products.reorderPointHint')"
              :error="errorOf('reorder_point', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
          <Field v-slot="{ field, state }" name="conversions">
            <ConversionFields
              class="@lg:col-span-2"
              :model-value="state.value"
              :units="units"
              :base-unit-name="baseUnitName"
              :error="errorOf('conversions', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
        </FormSection>
      </div>
      <div class="grid grid-cols-1 content-start gap-4">
        <FormSection :title="t('products.image')">
          <Field v-slot="{ field, state }" name="image">
            <ImageField :model-value="state.value" @update:model-value="field.handleChange" />
          </Field>
        </FormSection>
        <FormSection :title="t('products.sections.prices')" :description="t('products.pricesHint')">
          <Field v-slot="{ field, state }" name="purchase_price">
            <NumberField
              :model-value="state.value"
              suffix="đ"
              :label="t('products.purchasePrice')"
              :error="errorOf('purchase_price', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
          <Field v-slot="{ field, state }" name="sale_price">
            <NumberField
              :model-value="state.value"
              suffix="đ"
              :label="t('products.salePrice')"
              :error="errorOf('sale_price', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
          <Field v-slot="{ field, state }" name="vat_category_id">
            <SelectField
              :model-value="state.value"
              :label="t('products.vatCategory')"
              :options="vatCategories"
              :error="errorOf('vat_category_id', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
        </FormSection>
      </div>
    </div>
    <FormButtons :submit-label="t('save')" :is-saving="isSaving" @cancel="$emit('cancel')" />
  </form>
</template>
