<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { z } from 'zod'

import { useCategoryOptions } from '@/features/inventory/composables/use-category-options'
import { useStockCountOpening } from '@/features/inventory/composables/use-stock-count-changes'
import { useWarehouseOptions } from '@/features/inventory/composables/use-warehouse-options'
import FormAlert from '@/shared/components/form-alert.vue'
import FormButtons from '@/shared/components/form-buttons.vue'
import FormSection from '@/shared/components/form-section.vue'
import SelectField from '@/shared/components/select-field.vue'
import TextField from '@/shared/components/text-field.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'

const EVERY_PRODUCT = 'every'

const { t } = useI18n()
const router = useRouter()
const { user } = useCurrentUser()
const { toMessage } = useProblemMessage()
const { toFieldError, toApiFieldError, hasFieldErrors } = useFieldError()
const { warehouseOptions } = useWarehouseOptions()
const { categoryOptions } = useCategoryOptions()
const { mutateAsync: openCount, isPending, error } = useStockCountOpening()
const scopes = computed(() => [
  { value: EVERY_PRODUCT, label: t('counts.everyProduct') },
  ...categoryOptions.value,
])
const form = useForm({
  defaultValues: { warehouse_id: user.value?.warehouses[0]?.id ?? '', scope: EVERY_PRODUCT, note: '' },
  validators: {
    onSubmit: z.object({ warehouse_id: z.string().min(1), scope: z.string(), note: z.string().max(500) }),
  },
  onSubmit: async ({ value: { warehouse_id, scope, note } }) => {
    const request = {
      warehouse_id,
      category_id: scope === EVERY_PRODUCT ? null : scope,
      note: note || null,
    }
    const count = await openCount(request).catch(() => undefined)
    if (count) await router.push(`/stock/counts/${count.id}`)
  },
})
const { Field } = form

function errorOf(name: string, errors: readonly unknown[]): string | undefined {
  return toFieldError(errors) ?? toApiFieldError(error.value, name)
}
</script>

<template>
  <form class="grid grid-cols-1 gap-4" novalidate @submit.prevent="form.handleSubmit()">
    <FormAlert v-if="error && !hasFieldErrors(error)" :message="toMessage(error)" />
    <FormSection :title="t('counts.scope')" :description="t('counts.scopeHint')">
      <Field v-slot="{ field, state }" name="warehouse_id">
        <SelectField
          :model-value="state.value"
          :label="t('stock.warehouse')"
          :options="warehouseOptions"
          :error="errorOf('warehouse_id', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="scope">
        <SelectField
          :model-value="state.value"
          :label="t('counts.products')"
          :options="scopes"
          :error="errorOf('category_id', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="note">
        <TextField
          class="@lg:col-span-2"
          :model-value="state.value"
          autocomplete="off"
          :label="t('counts.note')"
          :error="errorOf('note', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
    </FormSection>
    <FormButtons
      :submit-label="t('counts.start')"
      :is-saving="isPending"
      @cancel="router.push('/stock/counts')"
    />
  </form>
</template>
